import type { ExamDetail } from "../types/exam";

export const EXAMS_CATALOG: ExamDetail[] = [
  {
    id: "UPSC",
    name: "UPSC Civil Services (CSE)",
    shortName: "UPSC CSE",
    category: "All-India Civil Services",
    eligibility: "Graduate in any discipline from a recognized university",
    ageLimit: "21–32 years (relaxations per category)",
    selectionProcess: ["Preliminary Objective Test (GS + CSAT)", "Mains Written Exam (9 Papers)", "Personality Test (Interview)"],
    languages: "English / Hindi + Scheduled Languages",
    description: "India's premier civil services examination for IAS, IPS, IFS, and allied Group A & B services.",
    subjects: [
      {
        id: "upsc-polity",
        name: "Polity & Constitution",
        chapters: [
          { id: "ch-upsc-pol-1", title: "Fundamental Rights & Writs (Art. 12–35)", estimatedMinutes: 45, difficulty: "Moderate", linkedPackId: "pack-upsc-polity" },
          { id: "ch-upsc-pol-2", title: "Parliament, Money Bills & Legislative Procedure", estimatedMinutes: 50, difficulty: "Hard", linkedPackId: "pack-upsc-polity" },
          { id: "ch-upsc-pol-3", title: "Constitutional Bodies (CAG, ECI, Finance Comm.)", estimatedMinutes: 40, difficulty: "Moderate", linkedPackId: "pack-upsc-polity" },
        ],
      },
      {
        id: "upsc-economy",
        name: "Indian Economy",
        chapters: [
          { id: "ch-upsc-eco-1", title: "RBI Monetary Policy Instruments (Repo, CRR, SLR)", estimatedMinutes: 40, difficulty: "Moderate", linkedPackId: "pack-banking-economy" },
          { id: "ch-upsc-eco-2", title: "Union Budget, Fiscal Deficit & FRBM Act", estimatedMinutes: 35, difficulty: "Moderate", linkedPackId: "pack-banking-economy" },
        ],
      },
      {
        id: "upsc-geo-his",
        name: "Geography & Modern History",
        chapters: [
          { id: "ch-upsc-geo-1", title: "Peninsular vs Himalayan River Systems", estimatedMinutes: 35, difficulty: "Easy", linkedPackId: "pack-upsc-polity" },
          { id: "ch-upsc-his-1", title: "Quit India Movement & 1942 Constitutional Talks", estimatedMinutes: 30, difficulty: "Easy", linkedPackId: "pack-upsc-polity" },
        ],
      },
    ],
  },
  {
    id: "SSC",
    name: "SSC CGL & CHSL",
    shortName: "SSC CGL",
    category: "Central Govt Staff Selection",
    eligibility: "Bachelor's Degree (CGL) / 10+2 (CHSL)",
    ageLimit: "18–30 years (post-wise variations)",
    selectionProcess: ["Tier-1 CBT (Qualifying)", "Tier-2 CBT (Merit + Typing/DEST)"],
    languages: "English / Hindi + Regional Languages",
    description: "Combined Graduate Level recruitment for central ministries, income tax, excise, and audit departments.",
    subjects: [
      {
        id: "ssc-quant",
        name: "Quantitative Aptitude",
        chapters: [
          { id: "ch-ssc-q-1", title: "Percentages, Profit-Loss & Successive Discounts", estimatedMinutes: 40, difficulty: "Easy", linkedPackId: "pack-ssc-quant" },
          { id: "ch-ssc-q-2", title: "Time, Work, Pipes & Cisterns", estimatedMinutes: 35, difficulty: "Moderate", linkedPackId: "pack-ssc-quant" },
        ],
      },
      {
        id: "ssc-reason",
        name: "General Intelligence & Reasoning",
        chapters: [
          { id: "ch-ssc-r-1", title: "Number Series, Analogy & Coding-Decoding", estimatedMinutes: 30, difficulty: "Easy", linkedPackId: "pack-ssc-quant" },
          { id: "ch-ssc-r-2", title: "Syllogisms & Logical Deduction", estimatedMinutes: 30, difficulty: "Moderate", linkedPackId: "pack-ssc-quant" },
        ],
      },
    ],
  },
  {
    id: "Banking",
    name: "IBPS PO, Clerk & SBI PO",
    shortName: "Banking PO",
    category: "Public Sector Banking",
    eligibility: "Graduate in any discipline from a recognized university",
    ageLimit: "20–30 years (PO) / 20–28 years (Clerk)",
    selectionProcess: ["Prelims CBT", "Mains CBT + Descriptive Writing", "Group Exercise & Interview (PO)"],
    languages: "English / Hindi + State Official Languages",
    description: "Annual recruitment examinations for Probationary Officers and Clerks across nationalized banks and SBI.",
    subjects: [
      {
        id: "bank-eco",
        name: "Banking & Financial Awareness",
        chapters: [
          { id: "ch-bank-e-1", title: "MPC Policy Tools, Inflation & Liquidity", estimatedMinutes: 35, difficulty: "Moderate", linkedPackId: "pack-banking-economy" },
          { id: "ch-bank-e-2", title: "NPAs, Basel III Norms & Priority Sector Lending", estimatedMinutes: 40, difficulty: "Hard", linkedPackId: "pack-banking-economy" },
        ],
      },
      {
        id: "bank-quant",
        name: "Data Interpretation & Speed Math",
        chapters: [
          { id: "ch-bank-q-1", title: "Compound Interest & Installment Shortcuts", estimatedMinutes: 35, difficulty: "Moderate", linkedPackId: "pack-ssc-quant" },
        ],
      },
    ],
  },
  {
    id: "Railways",
    name: "RRB NTPC & Group D",
    shortName: "RRB NTPC",
    category: "Indian Railways",
    eligibility: "10+2 / Graduate (post-specific)",
    ageLimit: "18–33 years (NTPC)",
    selectionProcess: ["CBT Stage 1", "CBT Stage 2", "CBAT / Typing Skill Test & DV"],
    languages: "English / Hindi + 13 Regional Languages",
    description: "Large-scale technical and non-technical recruitment across Indian Railways zones.",
    subjects: [
      {
        id: "rrb-sci",
        name: "General Science (NCERT)",
        chapters: [
          { id: "ch-rrb-s-1", title: "SI Units, Motion Laws & Work-Energy-Power", estimatedMinutes: 30, difficulty: "Easy", linkedPackId: "pack-railways-science" },
          { id: "ch-rrb-s-2", title: "Cell Structure, Organelles & Human Systems", estimatedMinutes: 35, difficulty: "Easy", linkedPackId: "pack-railways-science" },
        ],
      },
    ],
  },
  {
    id: "State PSC",
    name: "State PCS (UPPSC, MPPSC, BPSC)",
    shortName: "State PSC",
    category: "State Civil Services",
    eligibility: "Graduate in any discipline",
    ageLimit: "21–40 years (varies by state)",
    selectionProcess: ["Prelims Objective Exam", "Mains Descriptive Exam", "Interview"],
    languages: "English / Hindi / State Official Language",
    description: "State-level administrative, police, and revenue cadre examinations with state-specific GS focus.",
    subjects: [
      {
        id: "psc-pol",
        name: "Local Governance & Economy",
        chapters: [
          { id: "ch-psc-p-1", title: "73rd & 74th Amendments (Panchayati Raj & ULBs)", estimatedMinutes: 35, difficulty: "Moderate", linkedPackId: "pack-upsc-polity" },
          { id: "ch-psc-e-1", title: "National Income Identities (GDP, GNP, NNP)", estimatedMinutes: 30, difficulty: "Easy", linkedPackId: "pack-banking-economy" },
        ],
      },
    ],
  },
  {
    id: "CUET",
    name: "CUET UG & PG",
    shortName: "CUET",
    category: "University Entrance",
    eligibility: "Class 12 / Bachelor's degree for UG/PG programs",
    ageLimit: "No general upper age limit",
    selectionProcess: ["Domain CBT Exam + General Test", "Central/State University Counseling"],
    languages: "English / Hindi + 11 Regional Languages",
    description: "Common University Entrance Test for admission to Central Universities and participating institutions.",
    subjects: [
      {
        id: "cuet-gen",
        name: "General Test & NCERT Core",
        chapters: [
          { id: "ch-cuet-g-1", title: "Static GK, Indian Constitution & Current Events", estimatedMinutes: 30, difficulty: "Easy", linkedPackId: "pack-railways-science" },
          { id: "ch-cuet-g-2", title: "Quantitative Reasoning & Logical Patterns", estimatedMinutes: 35, difficulty: "Easy", linkedPackId: "pack-ssc-quant" },
        ],
      },
    ],
  },
];
