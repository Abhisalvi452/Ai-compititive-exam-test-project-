import type {
  DescriptivePrompt,
  ExamQuestion,
  MockTestConfig,
  StudyPack,
} from "../types/exam";

export const QUESTION_BANK: ExamQuestion[] = [
  {
    id: "upsc-pol-1",
    exam: "UPSC",
    subject: "Polity & Constitution",
    topic: "Constitutional Remedies",
    difficulty: "Moderate",
    marks: 2,
    negativeMarks: 0.66,
    pyqTag: "UPSC Prelims Pattern",
    stem: {
      en: "Which writ is issued by a higher court to a lower court or tribunal to prevent the latter from exceeding its jurisdiction?",
      hi: "किसी उच्च न्यायालय द्वारा निम्न न्यायालय या अधिकरण को अपने अधिकार क्षेत्र से बाहर जाने से रोकने के लिए कौन-सी रिट जारी की जाती है?",
    },
    options: {
      en: ["Mandamus", "Prohibition", "Quo Warranto", "Habeas Corpus"],
      hi: ["परमादेश (Mandamus)", "प्रतिषेध (Prohibition)", "अधिकार पृच्छा (Quo Warranto)", "बंदी प्रत्यक्षीकरण (Habeas Corpus)"],
    },
    correctIndex: 1,
    explanation: {
      en: "Prohibition ('to forbid') is issued by a higher court to a lower court or tribunal to prevent it from exceeding its jurisdiction or usurping a jurisdiction it does not possess.",
      hi: "प्रतिषेध ('रोकना') उच्च न्यायालय द्वारा निम्न न्यायालय या अधिकरण को अपने अधिकार क्षेत्र का अतिक्रमण करने से रोकने के लिए जारी किया जाता है।",
    },
  },
  {
    id: "upsc-pol-2",
    exam: "UPSC",
    subject: "Polity & Constitution",
    topic: "Money Bills",
    difficulty: "Hard",
    marks: 2,
    negativeMarks: 0.66,
    pyqTag: "Article 110",
    stem: {
      en: "Under Article 110 of the Constitution of India, if any question arises whether a Bill is a Money Bill or not, whose decision is final?",
      hi: "भारत के संविधान के अनुच्छेद 110 के तहत, यदि यह प्रश्न उठता है कि कोई विधेयक धन विधेयक है या नहीं, तो किसका निर्णय अंतिम होता है?",
    },
    options: {
      en: [
        "President of India",
        "Finance Minister",
        "Speaker of the Lok Sabha",
        "Chief Justice of India",
      ],
      hi: [
        "भारत के राष्ट्रपति",
        "वित्त मंत्री",
        "लोकसभा अध्यक्ष",
        "भारत के मुख्य न्यायाधीश",
      ],
    },
    correctIndex: 2,
    explanation: {
      en: "Article 110(3) explicitly states that the decision of the Speaker of the House of the People (Lok Sabha) shall be final on whether a Bill is a Money Bill.",
      hi: "अनुच्छेद 110(3) के अनुसार, कोई विधेयक धन विधेयक है या नहीं, इस पर लोकसभा अध्यक्ष का निर्णय अंतिम होता है।",
    },
  },
  {
    id: "upsc-eco-1",
    exam: "UPSC",
    subject: "Indian Economy",
    topic: "Monetary Policy",
    difficulty: "Moderate",
    marks: 2,
    negativeMarks: 0.66,
    pyqTag: "RBI Policy",
    stem: {
      en: "When the Reserve Bank of India reduces the Cash Reserve Ratio (CRR), what is the most immediate effect on the banking system?",
      hi: "जब भारतीय रिजर्व बैंक नकद आरक्षित अनुपात (CRR) को कम करता है, तो बैंकिंग प्रणाली पर इसका सबसे तात्कालिक प्रभाव क्या होता है?",
    },
    options: {
      en: [
        "Banks have more liquidity available for lending",
        "Government fiscal deficit automatically drops",
        "Direct tax revenue increases immediately",
        "Commercial banks must stop issuing treasury bills",
      ],
      hi: [
        "बैंकों के पास ऋण देने के लिए अधिक तरलता उपलब्ध होती है",
        "सरकार का राजकोषीय घाटा स्वतः कम हो जाता है",
        "प्रत्यक्ष कर राजस्व तुरंत बढ़ जाता है",
        "वाणिज्यिक बैंकों को ट्रेजरी बिल जारी करना बंद करना होता है",
      ],
    },
    correctIndex: 0,
    explanation: {
      en: "A lower CRR means banks must keep a smaller fraction of their Net Demand and Time Liabilities with the RBI, freeing up funds for credit creation.",
      hi: "कम CRR का अर्थ है कि बैंकों को अपनी शुद्ध मांग और सावधि देयताओं का कम हिस्सा RBI के पास रखना होता है, जिससे ऋण देने के लिए धन उपलब्ध होता है।",
    },
  },
  {
    id: "upsc-geo-1",
    exam: "UPSC",
    subject: "History & Geography",
    topic: "River Systems",
    difficulty: "Easy",
    marks: 2,
    negativeMarks: 0.66,
    stem: {
      en: "Which of the following Indian rivers flows westward into the Arabian Sea through a rift valley?",
      hi: "निम्नलिखित में से कौन-सी भारतीय नदी भ्रंश घाटी से होकर पश्चिम की ओर अरब सागर में गिरती है?",
    },
    options: {
      en: ["Godavari", "Mahanadi", "Narmada", "Kaveri"],
      hi: ["गोदावरी", "महानदी", "नर्मदा", "कावेरी"],
    },
    correctIndex: 2,
    explanation: {
      en: "The Narmada flows westward between the Vindhya and Satpura ranges in a rift valley before emptying into the Arabian Sea via the Gulf of Khambhat.",
      hi: "नर्मदा विंध्य और सतपुड़ा श्रेणियों के बीच एक भ्रंश घाटी में पश्चिम की ओर बहकर खंभात की खाड़ी से अरब सागर में गिरती है।",
    },
  },
  {
    id: "upsc-hist-1",
    exam: "UPSC",
    subject: "History & Geography",
    topic: "Modern History",
    difficulty: "Moderate",
    marks: 2,
    negativeMarks: 0.66,
    pyqTag: "1942 Movement",
    stem: {
      en: "Who drafted the 'Quit India' resolution moved at the Bombay session of the All India Congress Committee in August 1942?",
      hi: "अगस्त 1942 में अखिल भारतीय कांग्रेस कमेटी के बंबई अधिवेशन में पेश किया गया 'भारत छोड़ो' प्रस्ताव किसने तैयार किया था?",
    },
    options: {
      en: ["Jawaharlal Nehru", "Sardar Vallabhbhai Patel", "C. Rajagopalachari", "Subhas Chandra Bose"],
      hi: ["जवाहरलाल नेहरू", "सरदार वल्लभभाई पटेल", "सी. राजगोपालाचारी", "सुभाष चंद्र बोस"],
    },
    correctIndex: 0,
    explanation: {
      en: "Jawaharlal Nehru drafted and moved the Quit India resolution at Gowalia Tank Maidan on August 8, 1942, and Sardar Patel seconded it.",
      hi: "8 अगस्त 1942 को ग्वालिया टैंक मैदान में जवाहरलाल नेहरू ने भारत छोड़ो प्रस्ताव तैयार कर प्रस्तुत किया था।",
    },
  },
  {
    id: "ssc-quant-1",
    exam: "SSC",
    subject: "Quantitative Aptitude",
    topic: "Percentage & Ratio",
    difficulty: "Easy",
    marks: 2,
    negativeMarks: 0.5,
    pyqTag: "SSC CGL Tier-1",
    stem: {
      en: "If the price of sugar increases by 25%, by what percentage must a household reduce its consumption so that total expenditure remains unchanged?",
      hi: "यदि चीनी की कीमत 25% बढ़ जाती है, तो एक परिवार को अपनी खपत कितने प्रतिशत कम करनी चाहिए ताकि कुल खर्च अपरिवर्तित रहे?",
    },
    options: {
      en: ["16.67%", "20%", "25%", "22.5%"],
      hi: ["16.67%", "20%", "25%", "22.5%"],
    },
    correctIndex: 1,
    explanation: {
      en: "Required reduction = [R / (100 + R)] × 100 = [25 / 125] × 100 = 20%.",
      hi: "आवश्यक कमी = [25 / (100 + 25)] × 100 = 20%।",
    },
  },
  {
    id: "ssc-quant-2",
    exam: "SSC",
    subject: "Quantitative Aptitude",
    topic: "Time & Work",
    difficulty: "Moderate",
    marks: 2,
    negativeMarks: 0.5,
    stem: {
      en: "Pipe A can fill a tank in 12 hours and Pipe B can fill it in 18 hours. If both pipes are opened together, how long will they take to fill the tank?",
      hi: "पाइप A एक टंकी को 12 घंटे में भर सकता है और पाइप B इसे 18 घंटे में भर सकता है। दोनों पाइप एक साथ खोलने पर टंकी कितने समय में भर जाएगी?",
    },
    options: {
      en: ["6.8 hours", "7.2 hours", "7.5 hours", "8.0 hours"],
      hi: ["6.8 घंटे", "7.2 घंटे", "7.5 घंटे", "8.0 घंटे"],
    },
    correctIndex: 1,
    explanation: {
      en: "Combined rate = 1/12 + 1/18 = 5/36 tank per hour. Time = 36/5 = 7.2 hours.",
      hi: "संयुक्त दर = 1/12 + 1/18 = 5/36 टंकी प्रति घंटा। समय = 36/5 = 7.2 घंटे।",
    },
  },
  {
    id: "ssc-reas-1",
    exam: "SSC",
    subject: "Reasoning Ability",
    topic: "Number Series",
    difficulty: "Easy",
    marks: 2,
    negativeMarks: 0.5,
    stem: {
      en: "Find the next number in the series: 7, 14, 28, 56, 112, ?",
      hi: "श्रृंखला में अगली संख्या ज्ञात कीजिए: 7, 14, 28, 56, 112, ?",
    },
    options: {
      en: ["196", "214", "224", "248"],
      hi: ["196", "214", "224", "248"],
    },
    correctIndex: 2,
    explanation: {
      en: "Each term is multiplied by 2 to get the next term. 112 × 2 = 224.",
      hi: "प्रत्येक पद को 2 से गुणा किया गया है। 112 × 2 = 224।",
    },
  },
  {
    id: "ssc-eng-1",
    exam: "SSC",
    subject: "English Language",
    topic: "Vocabulary",
    difficulty: "Moderate",
    marks: 2,
    negativeMarks: 0.5,
    stem: {
      en: "Choose the word that is closest in meaning (synonym) to 'PRAGMATIC':",
      hi: "'PRAGMATIC' शब्द का सबसे निकटतम समानार्थी शब्द चुनें:",
    },
    options: {
      en: ["Idealistic", "Practical", "Erratic", "Hesitant"],
      hi: ["आदर्शवादी (Idealistic)", "व्यावहारिक (Practical)", "अनियमित (Erratic)", "संकोची (Hesitant)"],
    },
    correctIndex: 1,
    explanation: {
      en: "'Pragmatic' means dealing with things sensibly and realistically based on practical rather than purely theoretical considerations.",
      hi: "'Pragmatic' का अर्थ केवल सिद्धांतों के बजाय व्यावहारिक दृष्टिकोण से निर्णय लेना है।",
    },
  },
  {
    id: "bank-eco-1",
    exam: "Banking",
    subject: "Indian Economy",
    topic: "Banking Awareness",
    difficulty: "Moderate",
    marks: 1,
    negativeMarks: 0.25,
    pyqTag: "IBPS PO Pattern",
    stem: {
      en: "What is the primary policy instrument used by the RBI's Monetary Policy Committee (MPC) to control inflation in India?",
      hi: "भारत में मुद्रास्फीति को नियंत्रित करने के लिए RBI की मौद्रिक नीति समिति (MPC) द्वारा उपयोग किया जाने वाला मुख्य नीति उपकरण क्या है?",
    },
    options: {
      en: ["Repo Rate", "Customs Duty", "GST Slab", "Dividend Distribution Tax"],
      hi: ["रेपो रेट", "सीमा शुल्क", "GST स्लैब", "लाभांश वितरण कर"],
    },
    correctIndex: 0,
    explanation: {
      en: "The MPC meets bi-monthly to set the benchmark Policy Repo Rate under the flexible inflation targeting framework (4% ± 2%).",
      hi: "MPC लचीले मुद्रास्फीति लक्ष्य (4% ± 2%) के अंतर्गत नीतिगत रेपो रेट तय करती है।",
    },
  },
  {
    id: "bank-reas-1",
    exam: "Banking",
    subject: "Reasoning Ability",
    topic: "Syllogism",
    difficulty: "Moderate",
    marks: 1,
    negativeMarks: 0.25,
    stem: {
      en: "Statements: All ledgers are files. Some files are binders. Which conclusion definitely follows?",
      hi: "कथन: सभी लेज़र फ़ाइलें हैं। कुछ फ़ाइलें बाइंडर हैं। कौन-सा निष्कर्ष निश्चित रूप से अनुसरण करता है?",
    },
    options: {
      en: [
        "All ledgers are binders",
        "Some binders are files",
        "No binder is a ledger",
        "All files are ledgers",
      ],
      hi: [
        "सभी लेज़र बाइंडर हैं",
        "कुछ बाइंडर फ़ाइलें हैं",
        "कोई भी बाइंडर लेज़र नहीं है",
        "सभी फ़ाइलें लेज़र हैं",
      ],
    },
    correctIndex: 1,
    explanation: {
      en: "From 'Some files are binders', the converse 'Some binders are files' always definitely follows.",
      hi: "'कुछ फ़ाइलें बाइंडर हैं' का सीधा विलोम 'कुछ बाइंडर फ़ाइलें हैं' सदैव सत्य होता है।",
    },
  },
  {
    id: "bank-quant-1",
    exam: "Banking",
    subject: "Quantitative Aptitude",
    topic: "Compound Interest",
    difficulty: "Hard",
    marks: 1,
    negativeMarks: 0.25,
    stem: {
      en: "A sum of ₹10,000 is invested at 10% per annum compounded annually for 2 years. What is the compound interest earned?",
      hi: "₹10,000 की राशि 10% वार्षिक चक्रवृद्धि ब्याज दर पर 2 वर्षों के लिए निवेश की जाती है। अर्जित चक्रवृद्धि ब्याज क्या है?",
    },
    options: {
      en: ["₹2,000", "₹2,050", "₹2,100", "₹2,200"],
      hi: ["₹2,000", "₹2,050", "₹2,100", "₹2,200"],
    },
    correctIndex: 2,
    explanation: {
      en: "Effective 2-year rate at 10% CI = 10 + 10 + (10×10)/100 = 21%. So CI = 21% of ₹10,000 = ₹2,100.",
      hi: "10% चक्रवृद्धि ब्याज पर 2 वर्ष की प्रभावी दर = 21%। अतः ब्याज = ₹2,100।",
    },
  },
  {
    id: "rrb-sci-1",
    exam: "Railways",
    subject: "Science & Technology",
    topic: "Physics",
    difficulty: "Easy",
    marks: 1,
    negativeMarks: 0.33,
    pyqTag: "RRB NTPC",
    stem: {
      en: "Which unit is used to measure electric resistance in the International System of Units (SI)?",
      hi: "अंतर्राष्ट्रीय मात्रक प्रणाली (SI) में विद्युत प्रतिरोध को मापने के लिए किस इकाई का उपयोग किया जाता है?",
    },
    options: {
      en: ["Ampere", "Volt", "Ohm", "Watt"],
      hi: ["एम्पियर", "वोल्ट", "ओम", "वाट"],
    },
    correctIndex: 2,
    explanation: {
      en: "The SI unit of electrical resistance is the Ohm (Ω), defined as one volt per ampere.",
      hi: "विद्युत प्रतिरोध का SI मात्रक ओम (Ω) है।",
    },
  },
  {
    id: "rrb-sci-2",
    exam: "Railways",
    subject: "Science & Technology",
    topic: "Biology",
    difficulty: "Easy",
    marks: 1,
    negativeMarks: 0.33,
    stem: {
      en: "Which organelle is commonly called the powerhouse of the eukaryotic cell because it generates ATP?",
      hi: "ATP उत्पादन के कारण किस कोशिकांग को यूकैरियोटिक कोशिका का पावरहाउस कहा जाता है?",
    },
    options: {
      en: ["Ribosome", "Mitochondria", "Golgi apparatus", "Lysosome"],
      hi: ["राइबोसोम", "माइटोकॉन्ड्रिया", "गॉल्जी उपकरण", "लाइसोसोम"],
    },
    correctIndex: 1,
    explanation: {
      en: "Mitochondria carry out cellular respiration and generate most of the cell's supply of adenosine triphosphate (ATP).",
      hi: "माइटोकॉन्ड्रिया कोशिकीय श्वसन द्वारा ATP का निर्माण करते हैं।",
    },
  },
  {
    id: "psc-pol-1",
    exam: "State PSC",
    subject: "Polity & Constitution",
    topic: "Local Governance",
    difficulty: "Easy",
    marks: 2,
    negativeMarks: 0.5,
    stem: {
      en: "Which Constitutional Amendment Act gave constitutional status to Panchayati Raj Institutions in India?",
      hi: "किस संवैधानिक संशोधन अधिनियम ने भारत में पंचायती राज संस्थाओं को संवैधानिक दर्जा प्रदान किया?",
    },
    options: {
      en: ["42nd Amendment", "61st Amendment", "73rd Amendment", "86th Amendment"],
      hi: ["42वाँ संशोधन", "61वाँ संशोधन", "73वाँ संशोधन", "86वाँ संशोधन"],
    },
    correctIndex: 2,
    explanation: {
      en: "The 73rd Constitutional Amendment Act, 1992 added Part IX and the Eleventh Schedule to the Constitution, establishing Panchayati Raj.",
      hi: "73वें संवैधानिक संशोधन अधिनियम, 1992 ने संविधान में भाग IX और ग्यारहवीं अनुसूची जोड़ी।",
    },
  },
  {
    id: "cuet-eco-1",
    exam: "CUET",
    subject: "Indian Economy",
    topic: "Macroeconomics",
    difficulty: "Moderate",
    marks: 5,
    negativeMarks: 1,
    stem: {
      en: "Gross Domestic Product (GDP) at market price minus Net Indirect Taxes equals:",
      hi: "बाजार मूल्य पर सकल घरेलू उत्पाद (GDP) में से शुद्ध अप्रत्यक्ष कर घटाने पर क्या प्राप्त होता है?",
    },
    options: {
      en: [
        "GDP at factor cost",
        "Net National Product at market price",
        "Gross National Disposable Income",
        "Personal Disposable Income",
      ],
      hi: [
        "कारक लागत पर GDP",
        "बाजार मूल्य पर निवल राष्ट्रीय उत्पाद",
        "सकल राष्ट्रीय प्रयोज्य आय",
        "व्यक्तिगत प्रयोज्य आय",
      ],
    },
    correctIndex: 0,
    explanation: {
      en: "Market Price includes indirect taxes net of subsidies (NIT). Subtracting NIT converts market price to factor cost.",
      hi: "बाजार मूल्य में शुद्ध अप्रत्यक्ष कर शामिल होते हैं; उन्हें घटाने पर कारक लागत प्राप्त होती है।",
    },
  },
];

export const MOCK_TESTS: MockTestConfig[] = [
  {
    id: "upsc-gs-prelims-1",
    title: "UPSC Prelims GS Foundation Sprint",
    titleHi: "UPSC प्रारंभिक GS फाउंडेशन स्प्रिंट",
    exam: "UPSC",
    subject: "General Studies",
    durationMinutes: 12,
    totalMarks: 10,
    passingMarks: 4,
    negativeMarkingLabel: "-0.66 per wrong",
    language: "EN / HI",
    questionIds: ["upsc-pol-1", "upsc-pol-2", "upsc-eco-1", "upsc-geo-1", "upsc-hist-1"],
    description:
      "Bilingual Prelims drill covering Constitutional Remedies, Money Bills, RBI Monetary Policy, River Systems, and 1942 Modern History.",
  },
  {
    id: "ssc-cgl-tier1-1",
    title: "SSC CGL Tier-1 Rapid Drill",
    titleHi: "SSC CGL टियर-1 त्वरित अभ्यास",
    exam: "SSC",
    subject: "Quant, Reasoning & English",
    durationMinutes: 8,
    totalMarks: 8,
    passingMarks: 4,
    negativeMarkingLabel: "-0.50 per wrong",
    language: "EN / HI",
    questionIds: ["ssc-quant-1", "ssc-quant-2", "ssc-reas-1", "ssc-eng-1"],
    description:
      "High-speed mixed section practice with negative marking on percentages, pipes, series logic, and Tier-1 vocabulary.",
  },
  {
    id: "ibps-po-mixed-1",
    title: "IBPS PO Prelims Mixed Section",
    titleHi: "IBPS PO प्रारंभिक मिश्रित खंड",
    exam: "Banking",
    subject: "Economy, Reasoning & Quant",
    durationMinutes: 6,
    totalMarks: 3,
    passingMarks: 1.5,
    negativeMarkingLabel: "-0.25 per wrong",
    language: "EN / HI",
    questionIds: ["bank-eco-1", "bank-reas-1", "bank-quant-1"],
    description:
      "Focused banking prelims test combining MPC policy instruments, syllogism conversion, and compound interest speed math.",
  },
  {
    id: "rrb-psc-cuet-1",
    title: "Railways, State PSC & CUET Booster",
    titleHi: "रेलवे, राज्य PSC एवं CUET बूस्टर",
    exam: "Railways",
    subject: "Science, Polity & Economy",
    durationMinutes: 8,
    totalMarks: 9,
    passingMarks: 4,
    negativeMarkingLabel: "Exam-specific",
    language: "EN / HI",
    questionIds: ["rrb-sci-1", "rrb-sci-2", "psc-pol-1", "cuet-eco-1"],
    description:
      "Core NCERT-aligned static revision set covering SI units, cell biology, 73rd Amendment, and national income identities.",
  },
];

export const STUDY_PACKS: StudyPack[] = [
  {
    id: "pack-upsc-polity",
    title: "Indian Polity & Constitution Quick Notes",
    exam: "UPSC",
    subject: "Polity & Constitution",
    version: "v2.4",
    sizeMb: 14.2,
    pagesOrItems: "68 pages · 140 PYQs",
    updatedDate: "Dec 2026",
    summary:
      "Condensed article-by-article reference covering Fundamental Rights, Writs, Parliament, Federalism, and Constitutional Amendments.",
    chapters: [
      "Historical Background & Preamble",
      "Fundamental Rights & Five Writs (Art. 32)",
      "Parliamentary Procedures & Money Bills",
      "Constitutional & Statutory Bodies",
    ],
    notes: [
      {
        title: "Five Constitutional Writs (Art. 32 & 226)",
        keyPoints: [
          "Habeas Corpus ('to have the body'): protects against unlawful detention.",
          "Mandamus ('we command'): directs a public official to perform an official duty.",
          "Prohibition ('to forbid'): higher court stops a lower court/tribunal from exceeding jurisdiction.",
          "Certiorari ('to be certified'): quashes an order already passed in excess of jurisdiction.",
          "Quo Warranto ('by what authority'): checks the legality of a claim to a public office.",
        ],
        formulaOrArticle: "Art. 32 (Supreme Court) · Art. 226 (High Courts — wider scope)",
      },
      {
        title: "Money Bill Essentials",
        keyPoints: [
          "Introduced only in the Lok Sabha with prior recommendation of the President.",
          "Rajya Sabha can only recommend amendments and must return it within 14 days.",
          "No joint sitting (Art. 108) is permitted for a Money Bill.",
        ],
        formulaOrArticle: "Art. 110(3): Speaker's certification is final",
      },
    ],
  },
  {
    id: "pack-ssc-quant",
    title: "Arithmetic & Algebra Formula Compendium",
    exam: "SSC",
    subject: "Quantitative Aptitude",
    version: "v1.9",
    sizeMb: 8.6,
    pagesOrItems: "44 pages · 95 solved sets",
    updatedDate: "Nov 2026",
    summary:
      "High-speed shortcut formulas and worked examples for Percentage, Profit & Loss, Ratio, Time & Work, and Compound Interest.",
    chapters: [
      "Percentage Equivalence Table",
      "Time, Work & Pipes Efficiency Method",
      "Compound vs Simple Interest Ratios",
      "Algebraic Identities for Tier-1/2",
    ],
    notes: [
      {
        title: "Constant Expenditure Formula",
        keyPoints: [
          "When price rises by R%, reduce consumption by [R / (100 + R)] × 100%.",
          "When price drops by R%, increase consumption by [R / (100 - R)] × 100%.",
          "Key fractions: 1/6 = 16.67%, 1/7 = 14.28%, 1/8 = 12.5%, 1/9 = 11.11%.",
        ],
        formulaOrArticle: "Net % Change = a + b + (a × b) / 100",
      },
      {
        title: "Time & Work LCM Shortcut",
        keyPoints: [
          "Assume total work = LCM of individual completion times.",
          "Add efficiencies for pipes filling together; subtract for leak/drain pipes.",
        ],
        formulaOrArticle: "Combined Time = (A × B) / (A + B)",
      },
    ],
  },
  {
    id: "pack-bank-economy",
    title: "RBI Monetary Policy & Banking Awareness",
    exam: "Banking",
    subject: "Indian Economy",
    version: "v3.1",
    sizeMb: 11.4,
    pagesOrItems: "52 pages · 120 MCQs",
    updatedDate: "Dec 2026",
    summary:
      "Structured brief on Repo, Reverse Repo, CRR, SLR, SDF, inflation targeting, Basel norms, and recent priority sector guidelines.",
    chapters: [
      "Quantitative vs Qualitative RBI Tools",
      "Liquidity Adjustment Facility (LAF)",
      "NPAs, SARFAESI & Insolvency Code",
      "Financial Inclusion Schemes",
    ],
    notes: [
      {
        title: "Quantitative Monetary Instruments",
        keyPoints: [
          "Repo Rate: short-term collateralized lending rate by RBI to commercial banks.",
          "CRR: cash fraction of NDTL held strictly with RBI (no interest earned).",
          "SLR: fraction of NDTL held in liquid assets like cash, gold, or approved G-Secs.",
          "Cutting CRR or Repo expands banking liquidity and lowers borrowing costs.",
        ],
        formulaOrArticle: "Inflation Target: 4% CPI (±2%) under RBI Act Sec. 45ZA",
      },
    ],
  },
  {
    id: "pack-rrb-science",
    title: "NCERT General Science Revision Digest",
    exam: "Railways",
    subject: "Science & Technology",
    version: "v2.0",
    sizeMb: 9.8,
    pagesOrItems: "58 pages · 160 flashcards",
    updatedDate: "Oct 2026",
    summary:
      "Class 8–10 NCERT distilled tables covering SI units, chemical reactions, human organ systems, optics, and cell organelles.",
    chapters: [
      "SI Units, Force & Electricity Laws",
      "Acids, Bases, Salts & Periodic Trends",
      "Cell Structure & Human Physiology",
      "Vitamins, Diseases & Space Missions",
    ],
    notes: [
      {
        title: "Core SI Units & Electricity",
        keyPoints: [
          "Resistance → Ohm (Ω) · Current → Ampere (A) · Potential → Volt (V) · Power → Watt (W).",
          "Mitochondria synthesize ATP via aerobic cellular respiration.",
          "Ribosomes are the primary site of protein synthesis in both prokaryotes and eukaryotes.",
        ],
        formulaOrArticle: "Ohm's Law: V = I × R  |  Power: P = V × I = I²R",
      },
    ],
  },
];

export const DESCRIPTIVE_PROMPTS: DescriptivePrompt[] = [
  {
    id: "mains-fed-1",
    exam: "UPSC GS Mains Paper II",
    paper: "Polity & Governance",
    wordLimit: 250,
    marks: 15,
    prompt:
      "Examine the role of the Finance Commission in strengthening cooperative federalism in India. Highlight key challenges in horizontal devolution of taxes.",
    sampleStrongAnswer:
      "Constituted under Article 280 of the Indian Constitution, the Finance Commission (FC) acts as a quasi-judicial balancing wheel for fiscal federalism in India. By recommending both vertical devolution (Centre-to-States) and horizontal distribution (among States), it mitigates structural vertical fiscal imbalances where major revenue handles rest with the Union while core development duties lie with States.\n\nRole in strengthening cooperative federalism:\n1. Predictable formula-based transfers: Recent commissions shifted discretionary grants toward a higher untied share in the divisible pool (41% under the 15th FC), expanding fiscal autonomy for States to prioritize local needs.\n2. Equity and need-based equalization: Parameters such as income distance, demographic performance, area, and forest ecology channel resources toward fiscally weaker regions while rewarding conservation.\n3. Local body strengthening: Tied and untied grants to Panchayati Raj Institutions and urban local bodies under the 73rd and 74th Amendments deepen decentralized governance.\n\nKey challenges in horizontal devolution:\n1. Rising cesses and surcharges: Since cesses and surcharges are excluded from the divisible pool, the effective share transferred to States often falls below the headline recommendation.\n2. Equity vs efficiency tension: Better-performing southern and western States argue that high weightage for income distance penalizes fiscal discipline and population stabilization.\n3. Asymmetric expenditure burdens: Climate shocks and legacy liabilities vary widely, yet uniform formulas cannot fully capture state-specific shocks.\n\nWay forward: Broadening the divisible pool, strengthening data transparency via the GST Council and Finance Commission synergy, and using performance-linked incentive grants alongside equalization formulas will sustain resilient cooperative federalism.",
    sampleWeakAnswer:
      "The Finance Commission is very important for India because it gives money to states. Federalism means Centre and states work together nicely. Sometimes states complain that they do not get enough money while some states get more money. The government should give more funds to every state equally so that development happens everywhere in the country quickly.",
  },
  {
    id: "mains-eco-1",
    exam: "UPSC GS Mains Paper III",
    paper: "Indian Economy",
    wordLimit: 200,
    marks: 10,
    prompt:
      "Why is digital public infrastructure (DPI) considered a force multiplier for financial inclusion in India? Briefly note two key risks.",
    sampleStrongAnswer:
      "India's Digital Public Infrastructure (DPI)—anchored by Aadhaar, UPI, and the Account Aggregator framework—combines open protocols with public oversight to lower transaction and verification costs dramatically.\n\nWhy DPI acts as a force multiplier:\n1. Zero-friction onboarding: e-KYC via Aadhaar cut customer acquisition costs sharply, enabling Jan Dhan accounts for hundreds of millions of unbanked citizens.\n2. Instant, interoperable payments: UPI enabled low-value merchant and peer-to-peer transactions without expensive card infrastructure, bringing small vendors into the formal credit trail.\n3. Data-empowered lending: Consent-based cash-flow sharing allows MSMEs without collateral to access affordable formal credit.\n\nKey risks:\n1. Digital exclusion: Rural users with poor connectivity, limited literacy, or biometric authentication failures risk exclusion from essential welfare services.\n2. Cybersecurity and privacy threats: Concentrated identity and payment rails require strong encryption, real-time fraud monitoring, and robust enforcement of data protection laws.\n\nCombining offline-assisted last-mile access with strong privacy safeguards will make DPI both inclusive and resilient.",
    sampleWeakAnswer:
      "Digital payments like UPI are very popular nowadays. Everyone uses QR codes to buy vegetables and tea. Because of smartphones, banking has become easy and fast. However, internet scams sometimes happen so people should be careful with their OTP.",
  },
];
