import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PROMPT_LIBRARY_TEMPLATES } from "../data/promptLibrary";
import {
  buildInjectedPrompt,
  createCustomPromptTemplate,
  filterPromptTemplates,
  validateAccessibilityPrefs,
} from "./promptBuilder";

describe("promptBuilder — Part 25 Prompt Library & Context Injection", () => {
  it("loads curated library templates across all categories", () => {
    assert.ok(PROMPT_LIBRARY_TEMPLATES.length >= 24);
    const categories = new Set(PROMPT_LIBRARY_TEMPLATES.map((t) => t.category));
    assert.ok(categories.has("AI Tutor"));
    assert.ok(categories.has("Question Generator"));
    assert.ok(categories.has("Flashcards"));
    assert.ok(categories.has("Study Planner"));
  });

  it("filters prompt templates by category and search query", () => {
    const flashcards = filterPromptTemplates(PROMPT_LIBRARY_TEMPLATES, {
      category: "Flashcards",
      query: "",
    });
    assert.ok(flashcards.length >= 3);
    assert.ok(flashcards.every((t) => t.category === "Flashcards"));

    const writSearch = filterPromptTemplates(PROMPT_LIBRARY_TEMPLATES, {
      category: "All",
      query: "table",
    });
    assert.ok(writSearch.length >= 1);
  });

  it("injects exam, subject, difficulty, language, and placeholder input cleanly", () => {
    const tpl = PROMPT_LIBRARY_TEMPLATES[0];
    const built = buildInjectedPrompt(tpl, {
      input: "Money Bill vs Finance Bill",
      exam: "UPSC",
      subject: "Polity",
      difficulty: "Advanced",
      languageMode: "bilingual",
    });
    assert.match(built, /Target Exam: UPSC/);
    assert.match(built, /Subject: Polity/);
    assert.match(built, /Level: Advanced/);
    assert.match(built, /Money Bill vs Finance Bill/);
    assert.match(built, /bilingually/i);
    assert.equal(built.includes("{{input}}"), false);
  });

  it("validates and creates custom prompt templates safely", () => {
    const bad = createCustomPromptTemplate({
      name: "ab",
      category: "Revision",
      workflow: "summarize_notes",
      templateBody: "too short",
    });
    assert.equal(bad.ok, false);

    const good = createCustomPromptTemplate({
      name: "Polity Article Hook",
      category: "Revision",
      workflow: "concept_explainer",
      templateBody: "Give me 3 crisp memory hooks for {{input}} with PYQ angles.",
    });
    assert.equal(good.ok, true);
    if (good.ok) {
      assert.equal(good.template.version, "1.0.0");
      assert.equal(good.template.isCustom, true);
    }
  });
});

describe("promptBuilder — Parts 23 & 24 Accessibility Preferences", () => {
  it("falls back safely on invalid persisted accessibility preferences", () => {
    assert.deepEqual(validateAccessibilityPrefs(null), {
      textScale: "md",
      highContrast: false,
      reducedMotion: false,
    });
    assert.deepEqual(
      validateAccessibilityPrefs({ textScale: "huge", highContrast: 1, reducedMotion: false }),
      {
        textScale: "md",
        highContrast: true,
        reducedMotion: false,
      },
    );
    assert.deepEqual(
      validateAccessibilityPrefs({ textScale: "lg", highContrast: false, reducedMotion: true }),
      {
        textScale: "lg",
        highContrast: false,
        reducedMotion: true,
      },
    );
  });
});
