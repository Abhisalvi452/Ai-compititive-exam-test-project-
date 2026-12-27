import { GoogleGenAI } from "@google/genai";

export class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getDecisionsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new HttpError(
      503,
      "MISSING_API_KEY",
      "GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run live Gemini Decision 2 evaluations.",
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export interface MediaBlockInput {
  base64Data: string;
  mimeType: string;
}

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export function sanitizeImageBlock(media: unknown): {
  type: "image";
  data: string;
  mime_type: string;
  resolution: "low" | "medium" | "high";
} | null {
  if (!media || typeof media !== "object") return null;
  const candidate = media as Record<string, unknown>;
  const data = typeof candidate.base64Data === "string" ? candidate.base64Data.trim() : "";
  const mimeType = typeof candidate.mimeType === "string" ? candidate.mimeType.trim() : "";
  if (!data || !mimeType) return null;
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    throw new HttpError(
      400,
      "INVALID_MEDIA_TYPE",
      "Unsupported image format. Upload JPEG, PNG, WebP, or GIF.",
    );
  }
  // Rough byte size check (~10MB base64 ceiling to stay responsive)
  if (data.length > 14_000_000) {
    throw new HttpError(
      400,
      "MEDIA_TOO_LARGE",
      "Image exceeds the 10 MB upload limit.",
    );
  }
  return {
    type: "image",
    data,
    mime_type: mimeType,
    resolution: "medium",
  };
}

export function extractApiError(err: unknown): HttpError {
  if (err instanceof HttpError) return err;
  const anyErr = err as { status?: number; message?: string; code?: string } | null;
  const rawMessage = anyErr?.message || "Unexpected error calling Gemini Decisions API.";
  const status =
    typeof anyErr?.status === "number" && anyErr.status >= 400 && anyErr.status < 600
      ? anyErr.status
      : rawMessage.includes("API_KEY_INVALID") || rawMessage.includes("400")
        ? 400
        : rawMessage.includes("PERMISSION_DENIED") || rawMessage.includes("403")
          ? 403
          : rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("429")
            ? 429
            : rawMessage.includes("NOT_FOUND") || rawMessage.includes("404")
              ? 404
              : 502;
  const code =
    status === 429
      ? "RATE_LIMITED"
      : status === 403
        ? "PERMISSION_DENIED"
        : status === 400
          ? "BAD_REQUEST"
          : status === 404
            ? "NOT_FOUND"
            : "DECISIONS_API_ERROR";
  return new HttpError(status, code, rawMessage);
}

export const QUESTION_DIFFICULTY_CRITERIA = [
  "Easy foundation: direct single-fact recall or basic formula plug-in solvable in under 25 seconds.",
  "Moderate prelims: standard tier-1 competitive exam item requiring concept linkage or 1-2 reasoning steps.",
  "Hard tier-2 or mains: multi-statement elimination, layered logic, or non-trivial calculation trap.",
  "Expert analytical: deep synthesis, nuanced exception, or complex multi-step problem separating top percentiles.",
];

export const QUESTION_QUALITY_CRITERIA = [
  "Needs rewrite: ambiguous wording, missing context, factually flawed, or broken options.",
  "Needs review: solvable but has weak distractors, vague explanation, or formatting gaps.",
  "Solid practice item: clear stem, plausible distractors, accurate key, and helpful explanation.",
  "Publication benchmark: authentic exam framing, crisp unambiguous options, and high-yield teaching explanation.",
];

export interface AuditQuestionPayload {
  stem: string;
  options: string[];
  correctOptionIndex: number;
  explanation?: string;
  targetExam?: string;
  language?: string;
  image?: MediaBlockInput | null;
}

export async function auditQuestionWithDecisions(payload: AuditQuestionPayload) {
  const ai = getDecisionsClient();
  const structuredQuestion = {
    stem: payload.stem,
    options: payload.options.map((opt, idx) => ({
      label: String.fromCharCode(65 + idx),
      text: opt,
    })),
    marked_correct_option: String.fromCharCode(65 + payload.correctOptionIndex),
    explanation: payload.explanation || "(none provided)",
    target_exam: payload.targetExam || "General Competitive Exam",
    language: payload.language || "English",
  };

  const inputBlocks: Array<Record<string, unknown>> = [
    {
      type: "text",
      text: `Competitive exam question draft for quality audit and categorization:\n${JSON.stringify(structuredQuestion)}\n`,
    },
  ];

  const imgBlock = sanitizeImageBlock(payload.image);
  if (imgBlock) {
    inputBlocks.push(imgBlock);
  }

  const result = await ai.decisions.create({
    model: "gemini-decision-2",
    input: inputBlocks as never,
    questions: {
      is_exam_ready: {
        type: "noul",
        instructions:
          "Is this competitive exam question draft ready to publish as-is without factual errors, ambiguity, or missing essential context?",
        criteria: {
          true_description: "Accurate, clear, self-contained, and suitable for live student tests.",
          false_description: "Contains ambiguity, factual doubt, weak phrasing, or incomplete explanation/options.",
        },
      },
      has_unambiguous_answer: {
        type: "noul",
        instructions:
          "Does the marked_correct_option uniquely and unambiguously answer the question stem compared to the other options?",
        criteria: {
          true_description: "Exactly the marked option is clearly right and distractors are clearly wrong.",
          false_description: "Multiple options could be defended, or the marked answer appears incorrect or unclear.",
        },
      },
      has_sufficient_explanation: {
        type: "noul",
        instructions:
          "Does the provided explanation clearly justify why the marked answer is correct for a self-studying exam aspirant?",
        criteria: {
          true_description: "Explains the core rule, fact, or derivation clearly.",
          false_description: "Missing, circular, overly terse, or does not justify the answer.",
        },
      },
      is_pyq_style: {
        type: "noul",
        instructions:
          "Does this question follow authentic Indian competitive examination (UPSC/SSC/IBPS/RRB/State PSC) framing and phrasing standards?",
      },
      subject_category: {
        type: "choice",
        instructions: "Which primary competitive exam subject does this question belong to?",
        criteria: {
          quantitative_aptitude: "Arithmetic, algebra, geometry, trigonometry, data interpretation, mensuration.",
          reasoning_ability: "Puzzles, seating arrangement, syllogism, blood relations, coding-decoding, series.",
          polity_constitution: "Indian Constitution, Parliament, judiciary, federalism, governance, rights, amendments.",
          economy: "Macroeconomics, banking, RBI monetary policy, budget, fiscal policy, inflation, growth.",
          history_geography: "Ancient, medieval, modern history, Indian and world geography, environment basics.",
          science_technology: "Physics, chemistry, biology, space, defence tech, IT, biotechnology.",
          current_affairs: "Recent schemes, summits, awards, indices, appointments, international relations.",
          english_language: "Grammar, reading comprehension, vocabulary, para-jumbles, cloze tests.",
          other: "Outside standard subjects listed above.",
        },
      },
      cognitive_level: {
        type: "choice",
        instructions: "What cognitive skill level is primarily tested by this question?",
        criteria: {
          recall: "Direct retrieval of a memorized fact, date, article, or formula.",
          comprehension: "Understanding meaning, paraphrasing, or explaining a concept.",
          application: "Applying a known rule, theorem, or legal provision to a scenario.",
          analysis: "Evaluating multiple statements, spotting subtle traps, or synthesizing evidence.",
        },
      },
      exam_fit: {
        type: "choice",
        instructions: "Which Indian competitive exam category best matches the style and depth of this question?",
        criteria: {
          upsc: "UPSC Civil Services Prelims/Mains style analytical or statement-based items.",
          ssc: "SSC CGL/CHSL/MTS concise factual, quant, or grammar items.",
          banking: "IBPS/SBI/RBI PO/Clerk reasoning, DI, financial awareness, or verbal items.",
          railways: "RRB NTPC/Group D straightforward GK, science, or arithmetic items.",
          state_psc: "State civil services regional/static factual and constitutional items.",
          cuet: "NCERT Class 12 domain and general test undergraduate entrance items.",
          other: "Does not fit the specific exam styles above.",
        },
      },
      difficulty_rubric: {
        type: "score",
        instructions: "Rate the difficulty of this question for competitive exam aspirants.",
        criteria: QUESTION_DIFFICULTY_CRITERIA,
      },
      quality_rubric: {
        type: "score",
        instructions: "Rate the overall editorial and pedagogical quality of this question draft.",
        criteria: QUESTION_QUALITY_CRITERIA,
      },
    },
  });

  if (!result.answers) {
    throw new HttpError(
      400,
      "BLOCKED_OR_EMPTY",
      "The decision model did not return answers for this input. It may have triggered content safety checks.",
    );
  }

  return {
    model: "gemini-decision-2",
    answers: result.answers,
    criteria: {
      difficulty_rubric: QUESTION_DIFFICULTY_CRITERIA,
      quality_rubric: QUESTION_QUALITY_CRITERIA,
    },
  };
}

export const RELEVANCE_CRITERIA = [
  "Off-topic: misses the central demand of the question.",
  "Partial: touches the topic but ignores key directives or constraints.",
  "Aligned: addresses the core prompt directly with minor omissions.",
  "Focused: directly answers every directive with tight scope.",
];

export const DEPTH_CRITERIA = [
  "Surface assertions: generic opinions with no facts, articles, data, or mechanisms.",
  "Basic recall: mentions a few relevant points or terms without explanation.",
  "Substantive: supports points with accurate facts, schemes, articles, or reasoning.",
  "Authoritative: rich multidimensional evidence, case references, or crisp examples.",
];

export const STRUCTURE_CRITERIA = [
  "Disorganized: wall of text lacking introduction, logical flow, or conclusion.",
  "Loose outline: basic grouping but abrupt transitions or weak conclusion.",
  "Well structured: clear introduction, organized body points, and brief wrap-up.",
  "Exam benchmark: crisp framing, scannable logical sub-points, balanced synthesis.",
];

export const OVERALL_BAND_CRITERIA = [
  "Weak draft: fundamental gaps in relevance, accuracy, or structure.",
  "Developing: shows basic understanding but lacks depth and exam polish.",
  "Competent: solid average mains answer meeting standard expectations.",
  "Strong contender: clear, evidence-backed, well-balanced response.",
  "Top-rank benchmark: incisive structure, authoritative facts, and nuanced conclusion.",
];

export interface GradeAnswerPayload {
  prompt: string;
  examType: string;
  wordLimit: number;
  answerText: string;
  image?: MediaBlockInput | null;
}

export async function gradeAnswerWithDecisions(payload: GradeAnswerPayload) {
  const ai = getDecisionsClient();
  const wordCount = payload.answerText
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const submission = {
    exam_type: payload.examType,
    target_word_limit: payload.wordLimit,
    actual_word_count: wordCount,
    question_prompt: payload.prompt,
    student_answer: payload.answerText || "(Refer to attached handwritten answer image.)",
  };

  const inputBlocks: Array<Record<string, unknown>> = [
    {
      type: "text",
      text: `Evaluate this competitive exam descriptive/mains answer against the grading rubric:\n${JSON.stringify(submission)}\n`,
    },
  ];

  const imgBlock = sanitizeImageBlock(payload.image);
  if (imgBlock) {
    inputBlocks.push(imgBlock);
  }

  const result = await ai.decisions.create({
    model: "gemini-decision-2",
    input: inputBlocks as never,
    questions: {
      answers_prompt: {
        type: "noul",
        instructions:
          "Does the student's answer directly address the core demand and directive of question_prompt?",
      },
      includes_examples: {
        type: "noul",
        instructions:
          "Does the answer substantiate arguments with concrete examples, data, constitutional articles, statutes, reports, or historical cases?",
      },
      balanced_perspective: {
        type: "noul",
        instructions:
          "Does the answer present a nuanced, balanced viewpoint (acknowledging strengths, limitations, or way forward) rather than a one-sided assertion?",
      },
      tone_appropriate: {
        type: "noul",
        instructions:
          "Is the language formal, objective, neutral, and appropriate for civil services or competitive descriptive examinations?",
      },
      weakest_dimension: {
        type: "choice",
        instructions: "Which single dimension needs the most urgent improvement in this answer?",
        criteria: {
          relevance: "Strays from the prompt directive or misses part of the question.",
          factual_depth: "Needs sharper data, articles, schemes, cases, or concrete examples.",
          structure: "Needs cleaner introduction, logical headings/flow, and synthesis.",
          analytical_balance: "Too one-sided; needs counterpoints, challenges, or way forward.",
          conciseness: "Wordy, repetitive, or drifts past the ideal exam word limit.",
          other: "Other issue such as legibility or completeness.",
        },
      },
      relevance_score: {
        type: "score",
        instructions: "Score how directly and completely the answer addresses the question prompt.",
        criteria: RELEVANCE_CRITERIA,
      },
      depth_score: {
        type: "score",
        instructions: "Score the factual depth, examples, and conceptual rigor of the answer.",
        criteria: DEPTH_CRITERIA,
      },
      structure_score: {
        type: "score",
        instructions: "Score the organization, flow, clarity, and conclusion of the answer.",
        criteria: STRUCTURE_CRITERIA,
      },
      overall_band: {
        type: "score",
        instructions: "Assign the overall competitive exam mains answer quality band.",
        criteria: OVERALL_BAND_CRITERIA,
      },
    },
  });

  if (!result.answers) {
    throw new HttpError(
      400,
      "BLOCKED_OR_EMPTY",
      "The decision model did not return grading scores for this answer.",
    );
  }

  return {
    model: "gemini-decision-2",
    wordCount,
    answers: result.answers,
    criteria: {
      relevance_score: RELEVANCE_CRITERIA,
      depth_score: DEPTH_CRITERIA,
      structure_score: STRUCTURE_CRITERIA,
      overall_band: OVERALL_BAND_CRITERIA,
    },
  };
}

export const STUDY_PRIORITY_CRITERIA = [
  "Low priority: peripheral trivia or rarely tested background detail.",
  "Standard revision: useful supporting item for broad syllabus coverage.",
  "High yield: frequently examined concept worth focused practice.",
  "Critical must-master: recurring core exam topic with high scoring weight.",
];

export interface TriageItemInput {
  id: string;
  text: string;
}

export async function triageQuestionItem(item: TriageItemInput) {
  const ai = getDecisionsClient();
  const result = await ai.decisions.create({
    model: "gemini-decision-2",
    input: [
      {
        type: "text",
        text: `Classify and prioritize this competitive exam question or study doubt:\n${JSON.stringify({ text: item.text })}`,
      },
    ],
    questions: {
      is_high_yield: {
        type: "noul",
        instructions:
          "Is this topic or question high-yield for major Indian competitive exams (UPSC, SSC, Banking, Railways, State PSC)?",
      },
      needs_verification: {
        type: "noul",
        instructions:
          "Does the item contain time-sensitive statistics, current affairs claims, or ambiguous wording that a teacher should verify before adding to a mock test?",
      },
      subject_category: {
        type: "choice",
        instructions: "Pick the primary subject category.",
        criteria: {
          quantitative_aptitude: "Math, arithmetic, algebra, geometry, DI.",
          reasoning_ability: "Logic, puzzles, seating, coding, syllogisms.",
          polity_constitution: "Constitution, governance, rights, judiciary, Parliament.",
          economy: "RBI, inflation, budget, fiscal, banking, macroeconomics.",
          history_geography: "History, culture, geography, ecology.",
          science_technology: "Physics, chemistry, biology, tech, space.",
          current_affairs: "News, reports, awards, summits, schemes.",
          english_language: "Grammar, vocabulary, comprehension.",
          other: "Outside the subjects above.",
        },
      },
      exam_fit: {
        type: "choice",
        instructions: "Which exam does this item best fit?",
        criteria: {
          upsc: "Analytical, multi-statement, or GS Mains style.",
          ssc: "Concise static GK, quant, reasoning, or English.",
          banking: "Financial awareness, DI, high-speed reasoning, verbal.",
          railways: "Basic science, arithmetic, general knowledge.",
          state_psc: "State-level static/current exam style.",
          cuet: "NCERT conceptual entrance style.",
          other: "General or uncategorized.",
        },
      },
      priority_score: {
        type: "score",
        instructions: "Rate the revision priority of this item for a student preparing for upcoming prelims.",
        criteria: STUDY_PRIORITY_CRITERIA,
      },
      difficulty_rubric: {
        type: "score",
        instructions: "Rate the apparent difficulty level of this item.",
        criteria: QUESTION_DIFFICULTY_CRITERIA,
      },
    },
  });

  if (!result.answers) {
    throw new HttpError(
      400,
      "BLOCKED_OR_EMPTY",
      "The decision model did not return classification results for this item.",
    );
  }

  return {
    id: item.id,
    model: "gemini-decision-2",
    answers: result.answers,
    criteria: {
      priority_score: STUDY_PRIORITY_CRITERIA,
      difficulty_rubric: QUESTION_DIFFICULTY_CRITERIA,
    },
  };
}
