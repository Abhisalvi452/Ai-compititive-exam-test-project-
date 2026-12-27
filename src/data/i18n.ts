import type { AppLanguage } from "../types/exam";

export const UI_COPY: Record<
  AppLanguage,
  {
    brand: string;
    nav: {
      dashboard: string;
      tests: string;
      lab: string;
      grader: string;
      packs: string;
    };
    ctaStartTest: string;
    heroHeadline: string;
    heroSubhead: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    targetExamLabel: string;
    metrics: {
      attempts: string;
      accuracy: string;
      offlinePacks: string;
      dailyGoal: string;
    };
    studyCoachTitle: string;
    sections: {
      mockTests: string;
      studyPacks: string;
      questionLab: string;
      answerGrader: string;
      recentAttempts: string;
    };
    actions: {
      startExam: string;
      practiceMode: string;
      resumeTest: string;
      discardSession: string;
      saveOffline: string;
      savedOffline: string;
      removeOffline: string;
    };
  }
> = {
  en: {
    brand: "AI Exam Studio Pro",
    nav: {
      dashboard: "Dashboard",
      tests: "Mock Tests",
      lab: "Question Lab",
      grader: "Answer Grader",
      packs: "Study Packs",
    },
    ctaStartTest: "Start Mock Test",
    heroHeadline: "Focused preparation for India's competitive exams",
    heroSubhead:
      "Practice offline-ready bilingual mock tests, track accuracy with negative marking, and run calibrated question quality audits and rubric grading with Gemini Decision 2.",
    heroPrimaryCta: "Take a Mock Test",
    heroSecondaryCta: "Open Question Lab",
    targetExamLabel: "Target Exam",
    metrics: {
      attempts: "Tests Completed",
      accuracy: "Average Accuracy",
      offlinePacks: "Offline Packs",
      dailyGoal: "Daily MCQ Goal",
    },
    studyCoachTitle: "Study Guidance",
    sections: {
      mockTests: "Recommended Mock Tests",
      studyPacks: "Offline Study Packs",
      questionLab: "Question Audit & Classification Lab",
      answerGrader: "Descriptive Answer Rubric Grader",
      recentAttempts: "Recent Test Attempts",
    },
    actions: {
      startExam: "Exam Mode",
      practiceMode: "Practice Mode",
      resumeTest: "Resume Active Test",
      discardSession: "Discard",
      saveOffline: "Save Offline",
      savedOffline: "Saved Offline",
      removeOffline: "Remove",
    },
  },
  hi: {
    brand: "AI Exam Studio Pro",
    nav: {
      dashboard: "डैशबोर्ड",
      tests: "मॉक टेस्ट",
      lab: "प्रश्न लैब",
      grader: "उत्तर मूल्यांकन",
      packs: "स्टडी पैक",
    },
    ctaStartTest: "मॉक टेस्ट शुरू करें",
    heroHeadline: "प्रतियोगी परीक्षाओं की सटीक और केंद्रित तैयारी",
    heroSubhead:
      "द्विभाषी ऑफ़लाइन-रेडी मॉक टेस्ट दें, नेगेटिव मार्किंग के साथ सटीकता मापें, और Gemini Decision 2 के साथ प्रश्न गुणवत्ता ऑडिट व उत्तर मूल्यांकन करें।",
    heroPrimaryCta: "मॉक टेस्ट दें",
    heroSecondaryCta: "प्रश्न लैब खोलें",
    targetExamLabel: "लक्ष्य परीक्षा",
    metrics: {
      attempts: "पूर्ण टेस्ट",
      accuracy: "औसत सटीकता",
      offlinePacks: "ऑफ़लाइन पैक",
      dailyGoal: "दैनिक प्रश्न लक्ष्य",
    },
    studyCoachTitle: "अध्ययन मार्गदर्शन",
    sections: {
      mockTests: "प्रमुख मॉक टेस्ट",
      studyPacks: "ऑफ़लाइन स्टडी पैक",
      questionLab: "प्रश्न ऑडिट व वर्गीकरण लैब",
      answerGrader: "मुख्य परीक्षा उत्तर मूल्यांकन",
      recentAttempts: "हालिया टेस्ट परिणाम",
    },
    actions: {
      startExam: "परीक्षा मोड",
      practiceMode: "अभ्यास मोड",
      resumeTest: "अधूरा टेस्ट जारी रखें",
      discardSession: "हटाएं",
      saveOffline: "ऑफ़लाइन सहेजें",
      savedOffline: "ऑफ़लाइन सहेजा गया",
      removeOffline: "हटाएं",
    },
  },
};
