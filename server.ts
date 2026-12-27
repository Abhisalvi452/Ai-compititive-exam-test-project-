import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  auditQuestionWithDecisions,
  extractApiError,
  gradeAnswerWithDecisions,
  HttpError,
  triageQuestionItem,
} from "./server/decisions.ts";
import {
  getAiOrchestrationMetrics,
  PROMPT_TEMPLATES,
  runAiTutor,
  type TutorWorkflow,
} from "./server/aiTutor.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === "production";

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "16mb" }));

  const wrapV1 = (status: "ok" | "error", message: string, data: unknown) => ({
    status,
    message,
    data,
    timestamp: new Date().toISOString(),
    apiVersion: "v1",
    requestId: crypto.randomUUID().slice(0, 8),
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      decisionsConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // Part 18 Standardized Versioned API endpoints
  app.get("/api/v1/health", (_req, res) => {
    res.json(
      wrapV1("ok", "Service healthy", {
        appVersion: "1.5.0",
        aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        templatesCount: PROMPT_TEMPLATES.length,
      }),
    );
  });

  app.get("/api/v1/ai/templates", (_req, res) => {
    res.json(
      wrapV1(
        "ok",
        "Prompt template registry retrieved",
        PROMPT_TEMPLATES.map(({ instruction: _instruction, ...meta }) => meta),
      ),
    );
  });

  app.get("/api/v1/diagnostics", (_req, res) => {
    res.json(
      wrapV1("ok", "Aggregated orchestration metrics", {
        ai: getAiOrchestrationMetrics(),
        uptimeSeconds: Math.round(process.uptime()),
      }),
    );
  });

  app.post("/api/decisions/audit-question", async (req, res) => {
    try {
      const body = req.body ?? {};
      const stem = typeof body.stem === "string" ? body.stem.trim() : "";
      const options = Array.isArray(body.options)
        ? body.options.map((o: unknown) => (typeof o === "string" ? o.trim() : ""))
        : [];
      const correctOptionIndex = Number(body.correctOptionIndex);

      if (!stem || stem.length < 10) {
        throw new HttpError(400, "INVALID_INPUT", "Question stem must be at least 10 characters.");
      }
      if (options.length < 2 || options.some((o: string) => !o)) {
        throw new HttpError(400, "INVALID_INPUT", "Provide at least 2 non-empty answer options.");
      }
      if (
        !Number.isInteger(correctOptionIndex) ||
        correctOptionIndex < 0 ||
        correctOptionIndex >= options.length
      ) {
        throw new HttpError(400, "INVALID_INPUT", "Select a valid correct answer option.");
      }

      const data = await auditQuestionWithDecisions({
        stem,
        options,
        correctOptionIndex,
        explanation: typeof body.explanation === "string" ? body.explanation.trim() : "",
        targetExam: typeof body.targetExam === "string" ? body.targetExam.trim() : "",
        language: typeof body.language === "string" ? body.language.trim() : "English",
        image: body.image ?? null,
      });

      res.json(data);
    } catch (err) {
      const httpErr = extractApiError(err);
      res.status(httpErr.status).json({
        error: httpErr.message,
        code: httpErr.code,
      });
    }
  });

  app.post("/api/decisions/grade-answer", async (req, res) => {
    try {
      const body = req.body ?? {};
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      const answerText = typeof body.answerText === "string" ? body.answerText.trim() : "";
      const examType = typeof body.examType === "string" ? body.examType.trim() : "UPSC GS Mains";
      const wordLimit = Number.isFinite(Number(body.wordLimit))
        ? Math.max(50, Math.min(1500, Number(body.wordLimit)))
        : 250;
      const hasImage = Boolean(
        body.image && typeof body.image === "object" && typeof body.image.base64Data === "string" && body.image.base64Data.trim(),
      );

      if (!prompt || prompt.length < 10) {
        throw new HttpError(400, "INVALID_INPUT", "Provide a descriptive question prompt.");
      }
      if (!answerText && !hasImage) {
        throw new HttpError(
          400,
          "INVALID_INPUT",
          "Enter your written answer or attach a photo of your handwritten sheet.",
        );
      }

      const data = await gradeAnswerWithDecisions({
        prompt,
        examType,
        wordLimit,
        answerText,
        image: body.image ?? null,
      });

      res.json(data);
    } catch (err) {
      const httpErr = extractApiError(err);
      res.status(httpErr.status).json({
        error: httpErr.message,
        code: httpErr.code,
      });
    }
  });

  app.post("/api/decisions/triage-batch", async (req, res) => {
    try {
      const body = req.body ?? {};
      const items: Array<{ id: string; text: string }> = Array.isArray(body.items)
        ? body.items
            .slice(0, 8)
            .map((raw: unknown, idx: number) => {
              const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
              return {
                id: typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : `item-${idx + 1}`,
                text: typeof obj.text === "string" ? obj.text.trim() : "",
              };
            })
            .filter((item: { id: string; text: string }) => item.text.length >= 6)
        : [];

      if (items.length === 0) {
        throw new HttpError(
          400,
          "INVALID_INPUT",
          "Provide at least one question or study note (6+ characters).",
        );
      }

      const results = await Promise.all(items.map((item) => triageQuestionItem(item)));
      res.json({
        model: "gemini-decision-2",
        count: results.length,
        results,
      });
    } catch (err) {
      const httpErr = extractApiError(err);
      res.status(httpErr.status).json({
        error: httpErr.message,
        code: httpErr.code,
      });
    }
  });

  app.post("/api/ai/tutor", async (req, res) => {
    try {
      const body = req.body ?? {};
      const allowedWorkflows: TutorWorkflow[] = [
        "doubt_solver",
        "concept_explainer",
        "study_planner",
        "flashcards",
        "translator",
        "quiz_generator",
        "summarize_notes",
      ];
      const workflow = allowedWorkflows.includes(body.workflow)
        ? (body.workflow as TutorWorkflow)
        : "doubt_solver";
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      const targetExam =
        typeof body.targetExam === "string" && body.targetExam.trim()
          ? body.targetExam.trim()
          : "UPSC / SSC / Banking";
      const language = body.language === "hi" ? "hi" : "en";
      const previousInteractionId =
        typeof body.previousInteractionId === "string" && body.previousInteractionId.trim()
          ? body.previousInteractionId.trim()
          : undefined;

      if (!prompt || prompt.length < 4) {
        throw new HttpError(400, "INVALID_INPUT", "Enter a question or topic (at least 4 characters).");
      }

      const data = await runAiTutor({
        workflow,
        prompt,
        targetExam,
        language,
        previousInteractionId,
      });
      res.json(data);
    } catch (err) {
      const httpErr = extractApiError(err);
      res.status(httpErr.status).json({
        error: httpErr.message,
        code: httpErr.code,
      });
    }
  });

  app.post("/api/v1/ai/tutor", async (req, res) => {
    try {
      const body = req.body ?? {};
      const allowedWorkflows: TutorWorkflow[] = [
        "doubt_solver",
        "concept_explainer",
        "study_planner",
        "flashcards",
        "translator",
        "quiz_generator",
        "summarize_notes",
      ];
      const workflow = allowedWorkflows.includes(body.workflow)
        ? (body.workflow as TutorWorkflow)
        : "doubt_solver";
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      if (!prompt || prompt.length < 4) {
        throw new HttpError(400, "INVALID_INPUT", "Enter a question or topic (at least 4 characters).");
      }
      const data = await runAiTutor({
        workflow,
        prompt,
        targetExam:
          typeof body.targetExam === "string" && body.targetExam.trim()
            ? body.targetExam.trim()
            : "UPSC / SSC / Banking",
        language: body.language === "hi" ? "hi" : "en",
        previousInteractionId:
          typeof body.previousInteractionId === "string" && body.previousInteractionId.trim()
            ? body.previousInteractionId.trim()
            : undefined,
      });
      res.json(wrapV1("ok", "AI orchestration complete", data));
    } catch (err) {
      const httpErr = extractApiError(err);
      res
        .status(httpErr.status)
        .json(wrapV1("error", httpErr.message, { code: httpErr.code }));
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Exam Studio Pro server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
