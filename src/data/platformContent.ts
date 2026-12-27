import type {
  AppNotification,
  CurrentAffairItem,
  FlashcardItem,
} from "../types/exam";

export const CURRENT_AFFAIRS: CurrentAffairItem[] = [
  {
    id: "ca-1",
    date: "26 Dec 2026",
    category: "Economy",
    exams: ["UPSC", "Banking", "SSC"],
    title: "RBI Maintains Flexible Inflation Targeting Band Review Focus",
    summary:
      "The Monetary Policy Committee reiterated its statutory anchor of 4% headline CPI inflation with a tolerance band of ±2%, emphasizing liquidity calibration through variable rate operations.",
    keyTakeaways: [
      "MPC is a 6-member statutory committee constituted under Section 45ZB of the RBI Act, 1934.",
      "Three members are from the RBI (Governor as ex-officio Chairperson) and three appointed by the Central Government.",
      "Failure to meet the inflation band for three consecutive quarters requires a formal report to the Government.",
    ],
    prelimsAngle: "Know the difference between Repo Rate, Standing Deposit Facility (SDF), and Cash Reserve Ratio (CRR).",
  },
  {
    id: "ca-2",
    date: "25 Dec 2026",
    category: "Polity",
    exams: ["UPSC", "State PSC"],
    title: "Finance Commission Consultations Highlight Horizontal Equity Parameters",
    summary:
      "State finance secretaries met to present memoranda on vertical share, green energy transition incentives, and population stabilization weights under Article 280 fiscal federalism.",
    keyTakeaways: [
      "Constituted every five years by the President under Article 280 of the Constitution.",
      "15th Finance Commission used income distance (45%), population 2011 (15%), area (15%), demographic performance (12.5%), forest & ecology (10%), and tax effort (2.5%).",
      "Recommendations are advisory in nature and laid before both Houses of Parliament.",
    ],
    prelimsAngle: "Article 280 (constitution) vs Article 281 (recommendations laid before Parliament).",
  },
  {
    id: "ca-3",
    date: "24 Dec 2026",
    category: "Science",
    exams: ["UPSC", "Railways", "SSC"],
    title: "ISRO Advances Reusable Launch Vehicle Landing & Semi-Cryogenic Tests",
    summary:
      "India's space program progressed toward lower cost-per-kilogram orbital access through autonomous landing trials and cleaner RP-1/LOX semi-cryogenic propulsion.",
    keyTakeaways: [
      "Semi-cryogenic engines burn refined kerosene (Isrosene) with liquid oxygen (LOX).",
      "Compared with cryogenic engines (LH2 + LOX), semi-cryogenic fuels are denser and easier to store at ambient temperatures.",
      "Supports heavier payloads and future reusable first-stage recovery.",
    ],
    prelimsAngle: "Distinguish solid, hypergolic liquid (Vikas), semi-cryogenic, and cryogenic stages.",
  },
  {
    id: "ca-4",
    date: "23 Dec 2026",
    category: "Environment",
    exams: ["UPSC", "State PSC", "CUET"],
    title: "Expansion of Ramsar Wetland Monitoring Under National Wetland Programme",
    summary:
      "Hydrological health audits across Ramsar wetlands highlighted the importance of buffer-zone silt management and migratory bird flyway conservation.",
    keyTakeaways: [
      "Ramsar Convention was adopted in 1971 in Iran for the conservation and wise use of wetlands.",
      "Montreux Record is a register of Ramsar sites facing ecological change; Keoladeo National Park and Loktak Lake are listed from India.",
      "Wetlands act as natural carbon sinks, flood buffers, and groundwater recharge zones.",
    ],
    prelimsAngle: "Remember the Montreux Record distinction and India's oldest Ramsar sites (Chilika Lake & Keoladeo NP).",
  },
  {
    id: "ca-5",
    date: "22 Dec 2026",
    category: "International",
    exams: ["UPSC", "Banking", "SSC"],
    title: "Global Digital Public Infrastructure Cooperation Expands Cross-Border Payments",
    summary:
      "Multilateral working groups endorsed interoperable fast-payment corridors modeled on open API standards to cut remittance fees for migrant workers.",
    keyTakeaways: [
      "Open-source DPI layers typically cover Digital Identity, Fast Payments, and Consent-Based Data Exchange.",
      "Lower remittance costs align with UN SDG Target 10.c (reducing transaction costs below 3%).",
      "Cross-border linkages require harmonized AML/KYC safeguards and data localization clarity.",
    ],
    prelimsAngle: "Link UPI international linkages with SDG 10.c and balance-of-payments current account transfers.",
  },
];

export const INITIAL_FLASHCARDS: FlashcardItem[] = [
  {
    id: "fc-1",
    subject: "Polity & Constitution",
    exam: "UPSC",
    front: "Which five writs can the Supreme Court issue under Article 32?",
    back: "Habeas Corpus, Mandamus, Prohibition, Certiorari, and Quo Warranto.",
    mastery: "new",
  },
  {
    id: "fc-2",
    subject: "Polity & Constitution",
    exam: "UPSC",
    front: "Who has the final authority to decide whether a Bill is a Money Bill (Article 110)?",
    back: "The Speaker of the Lok Sabha. This decision is final under Article 110(3).",
    mastery: "new",
  },
  {
    id: "fc-3",
    subject: "Quantitative Aptitude",
    exam: "SSC",
    front: "If price rises by R%, what percentage consumption cut keeps expenditure constant?",
    back: "Reduction % = [R / (100 + R)] × 100. Example: +25% price → 20% consumption cut.",
    mastery: "new",
  },
  {
    id: "fc-4",
    subject: "Indian Economy",
    exam: "Banking",
    front: "What is the effective 2-year compound interest rate at r% per annum compounded yearly?",
    back: "2r + (r² / 100)%. Example: at 10%, effective 2-year CI = 20 + 1 = 21%.",
    mastery: "new",
  },
  {
    id: "fc-5",
    subject: "Science & Technology",
    exam: "Railways",
    front: "Define the SI unit of electrical resistance (Ohm) in base derived units.",
    back: "1 Ohm (Ω) = 1 Volt / 1 Ampere (V·A⁻¹).",
    mastery: "new",
  },
  {
    id: "fc-6",
    subject: "Polity & Constitution",
    exam: "State PSC",
    front: "Which Constitutional Amendments gave status to Panchayati Raj & Municipalities?",
    back: "73rd Amendment Act (1992) added Part IX / 11th Schedule; 74th Amendment added Part IXA / 12th Schedule.",
    mastery: "new",
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: "n-1",
    title: "Daily Current Affairs Digest Updated",
    body: "5 exam-focused briefs added across Economy, Polity, Science, Environment, and International Relations.",
    category: "Current Affairs",
    date: "Today",
    read: false,
    targetView: "affairs",
  },
  {
    id: "n-2",
    title: "Scheduled Spaced Revision Reminder",
    body: "You have 6 flashcards waiting in your revision deck. Completing a quick 3-minute session boosts retention.",
    category: "Revision",
    date: "Today",
    read: false,
    targetView: "flashcards",
  },
  {
    id: "n-3",
    title: "Audit Draft Questions Before Publishing",
    body: "Use the Question Audit Lab with Gemini Decision 2 to verify uniqueness, difficulty, and explanation clarity.",
    category: "Exam Alert",
    date: "Yesterday",
    read: false,
    targetView: "lab",
  },
  {
    id: "n-4",
    title: "Offline Backup Recommended",
    body: "Export your complete JSON backup from Profile & Backup Vault to keep attempts and custom CMS questions safe.",
    category: "Achievement",
    date: "Dec 24",
    read: true,
    targetView: "settings",
  },
];
