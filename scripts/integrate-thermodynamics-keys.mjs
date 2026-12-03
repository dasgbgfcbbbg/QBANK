import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const QUESTIONS_PATH = path.join(ROOT, 'src/data/questions.json');
const CHAPTERS_PATH = path.join(ROOT, 'src/data/chapters.json');
const REPORT_PATH = path.join(ROOT, 'src/data/extractionReport.json');

/**
 * Audited Q1-Q178 answer keys for Thermodynamics & Thermochemistry from:
 * public/assets/aistudio/Answer_Key_-_Thermodynamics_and_Thermochemistry_d9ffe742.pdf
 * plus direct verification of slide diagrams in q8, q11, q38, q47, q59, q61, q66, q67, q70+q71, q82, q96, q106, q125.
 *
 * Note: In the original extracted slides, slide 70 (question + 3 graphs) and slide 71 (options 1-4)
 * were one split question, so merging slide 71 onto q70 yields 178 questions matching PDF Q1..Q178 1-for-1.
 *
 * tuple: [pdfQNum, kind, value, unitOrRaw, solutionWorking]
 */
const CQ_CH2_KEYS = [
  [1, 'mcq', 'A', '(1)', 'A-IV, B-III, C-V, D-I, E-II'],
  [2, 'mcq', 'C', '(3) Work', ''],
  [3, 'mcq', 'B', '(2) H, U, V', ''],
  [4, 'unv', 'subjective_or_mcq', 'See note', 'Open: animal, plant, tree, pond. Closed: Earth, pressure cooker, container with lid, container with piston. Isolated: universe, thermos.'],
  [5, 'num', 4, null, 'Molar heat capacity, molarity, E°, molar mass'],
  [6, 'unv', 'mcq', 'Figure ambiguous (Diabatic / Thermally conducting)', 'Diagram shows heat exchange across wall; both (1) Diabatic walls and (3) Thermally conducting walls describe this.'],
  [7, 'mcq', 'A', '(1)', 'Open beaker = open system'],
  [8, 'mcq', 'C', '(3)*', 'Diagram shows q = 0; adiabatic wall does not permit heat transfer through the boundary.'],
  [9, 'mcq', 'A', '(1)', ''],
  [10, 'mcq', 'D', '(4)', 'A false, R true'],
  [11, 'mcq', 'A', '(1)', 'Diagram A = Isolated (2), B = Open (1), C = Closed (3)'],
  [12, 'mcq', 'C', '(3) Rate', ''],
  [13, 'mcq', 'C', '(3)', 'Closed copper vessel = closed system'],
  [14, 'mcq', 'D', '(4) p, V, T and amount', ''],
  [15, 'mcq', 'C', '(3) Remains constant', 'Intensive'],
  [16, 'mcq', 'B', '(2)', 'H state function, q path function'],
  [17, 'mcq', 'B', '(2) -608 J', '-3 x 2 = -6 L atm'],
  [18, 'mcq', 'D', '(4) q', ''],
  [19, 'mcq', 'B', '(2) x/y intensive', ''],
  [20, 'mcq', 'B', '(2) Path dependent', ''],
  [21, 'mcq', 'A', '(1) 499.9 kJ', 'w = -10^5(0.001 - 5)'],
  [22, 'mcq', 'A', '(1)', 'w = -p_ext(Vf - Vi)'],
  [23, 'mcq', 'B', '(2) -900 J', ''],
  [24, 'num', 1.07, 'kJ', '(60/27) x 24 x 20 = 1066.7 J = 1.07 kJ'],
  [25, 'num', -7.151, 'kJ', '-753 - 6030 - 368 J = -7.151 kJ'],
  [26, 'num', 6270, 'J', '50 x 4.18 x 30'],
  [27, 'num', 4988, 'J', 'Monoatomic: 3/2 RT, T = 400 K'],
  [28, 'num', 3741, 'J', '3 x 3/2 R x 100 (monoatomic)'],
  [29, 'mcq', 'C', '(3) 0', ''],
  [30, 'mcq', 'B', '(2)', 'Chemical, mechanical and thermal'],
  [31, 'mcq', 'B', '(2)', 'Released (or absorbed) during phase change'],
  [32, 'mcq', 'B', '(2)', 'Both specific properties'],
  [33, 'mcq', 'B', '(2) Constant temperature', ''],
  [34, 'mcq', 'A', '(1) -0.5 L atm', ''],
  [35, 'mcq', 'B', '(2) Work', ''],
  [36, 'mcq', 'B', '(2) +150 cal', ''],
  [37, 'mcq', 'C', '(3) Delta U = q + W', ''],
  [38, 'mcq', 'A', '(1) -50 kJ', 'w = -1/2(1+2) bar x 1 m^3 = -150 kJ; Delta U = 100 - 150 = -50 kJ'],
  [39, 'mcq', 'C', '(3) -213 J', 'w = -1013 J'],
  [40, 'mcq', 'C', '(3)', 'Delta U = q - W, closed system'],
  [41, 'mcq', 'C', '(3) q = 0', ''],
  [42, 'mcq', 'B', '(2) Any process', ''],
  [43, 'mcq', 'A', '(1) -200 J', ''],
  [44, 'mcq', 'A', '(1)', ''],
  [45, 'mcq', 'A', '(1) 300 J', ''],
  [46, 'mcq', 'D', '(4) None of these', "Irreversible; tea's temperature changes"],
  [47, 'mcq', 'D', '(4) A-III, B-I, C-IV, D-II', 'A-III (Reversible), B-I (Adiabatic), C-IV (Isothermal), D-II (Cyclic)'],
  [48, 'mcq', 'C', '(3)', ''],
  [49, 'mcq', 'A', '(1) -30 J', '0.3 L bar = 30 J (negative by sign convention)'],
  [50, 'mcq', 'A', '(1) Isothermal', ''],
  [51, 'mcq', 'B', '(2)', 'q = Delta E = 800 J, w = 0'],
  [52, 'mcq', 'C', '(3) w_irr < w_rev', ''],
  [53, 'mcq', 'C', '(3) Delta U = 0', ''],
  [54, 'mcq', 'A', '(1) H2 + I2', 'Delta n_g = 0'],
  [55, 'mcq', 'C', '(3) H2 + Br2', ''],
  [56, 'mcq', 'B', '(2) -3RT', 'Delta n_g = 3 - 6'],
  [57, 'mcq', 'C', '(3) -1364.0 kJ', 'Delta n_g = -1'],
  [58, 'mcq', 'C', '(3) 44.0 L atm', '30 + (20 - 6)'],
  [59, 'mcq', 'A', '(1) Isochoric, Isobaric, Isothermal', 'V-T plot: A->B constant V (Isochoric), B->C (Isobaric), C->A constant T (Isothermal)'],
  [60, 'mcq', 'B', '(2) Infinity', ''],
  [61, 'mcq', 'C', '(3) 10^2 pi J', 'Circle radii 10 kPa and 10 L -> area = pi x 10^4 x 10^-2 = 10^2 pi J'],
  [62, 'mcq', 'B', '(2) 3 cal', 'Cv = 3/2 R'],
  [63, 'mcq', 'B', '(2) Cv', ''],
  [64, 'num', 3, null, 'U, V, H'],
  [65, 'mcq', 'A', '(1)', 'Adiabatic: T rises; diathermic: T same'],
  [66, 'mcq', 'A', '(1) (B) and (D)', 'P vs V_m straight line (B) and U vs V_m sloped (D) do not represent isothermal ideal gas'],
  [67, 'num', 304, 'J', 'w = -3.00 atm x (2 - 1) L = -3 L atm = -304 J (slide prints (-) ___ J)'],
  [68, 'mcq', 'B', '(2) D > C = A > B', ''],
  [69, 'mcq', 'B', '(2)', 'Delta U > 0, q = 0, w > 0'],
  [70, 'mcq', 'B', '(2) All equal', 'Zero for any cycle'],
  [71, 'mcq', 'D', '(4) 0 J', ''],
  [72, 'mcq', 'D', '(4) -404 J', '-4 L atm'],
  [73, 'mcq', 'B', '(2) Delta H - Delta U = RT', ''],
  [74, 'mcq', 'A', '(1) 27.0 kcal', '(10 - 1) x 3'],
  [75, 'mcq', 'B', '(2) (ii) and (iii)', ''],
  [76, 'mcq', 'A', '(1) -1381.8 cal', '-2.303 x 2 x 300 x 1'],
  [77, 'mcq', 'B', '(2) -11.488 kJ', ''],
  [78, 'mcq', 'B', '(2) -2.5 kJ', ''],
  [79, 'mcq', 'A', '(1) 250 K', ''],
  [80, 'mcq', 'B', '(2) 1.50', 'gamma - 1 = 1/2'],
  [81, 'mcq', 'A', '(1) -800 R ln 2', 'Isothermal expansion at 400 K from 2 atm to 1 atm (2 mol): w = -2 x R x 400 x ln 2'],
  [82, 'mcq', 'D', '(4) -273.15 cal', '-nRT = -0.5 x 2 x 273.15'],
  [83, 'mcq', 'B', '(2) T2 = T1', ''],
  [84, 'mcq', 'B', '(2) 720 cal', 'T2 = 420 K'],
  [85, 'mcq', 'A', '(1) 150 K, 900 cal', ''],
  [86, 'mcq', 'D', '(4) 2.303 kcal', ''],
  [87, 'mcq', 'D', '(4) -505 J', ''],
  [88, 'mcq', 'C', '(3) 1.53', 'Calculated 1.51; nearest option'],
  [89, 'mcq', 'D', '(4) Monoatomic', 'C = 2.5R taken as Cp'],
  [90, 'mcq', 'D', '(4) 6 cal', 'Cv = 4 cal'],
  [91, 'mcq', 'D', '(4)', '0, 1.718 kJ, -1.718 kJ'],
  [92, 'mcq', 'B', '(2) 348 K, 300 J', ''],
  [93, 'num', 1200, 'J', 'q = p_ext Delta V = 80 kPa x 15 dm^3 = 1200 J'],
  [94, 'mcq', 'C', '(3)', 'Delta H = Delta U + Delta n_g RT'],
  [95, 'mcq', 'C', '(3) 1', 'Curve 1 on P-V diagram is horizontal (constant pressure = isobaric); listed at option (3)'],
  [96, 'mcq', 'A', '(1)', 'A-III, B-I, C-IV, D-II'],
  [97, 'mcq', 'C', '(3) 2.48 x 10^3 J', ''],
  [98, 'mcq', 'D', '(4) Zero', ''],
  [99, 'mcq', 'C', '(3) Liquid to vapour', ''],
  [100, 'mcq', 'D', '(4) 3C2H2 to C6H6(l)', ''],
  [101, 'mcq', 'A', '(1) 0.5', '186.5/373'],
  [102, 'mcq', 'D', '(4) 0.3 cal/K', '80/273'],
  [103, 'mcq', 'A', '(1) 30 J/K mol', ''],
  [104, 'mcq', 'C', '(3) 95.73 J/K', ''],
  [105, 'mcq', 'C', '(3)', 'Curve (3) encloses the largest area under the p-V isothermal expansion curve'],
  [106, 'unv', 'subjective_or_mcq', 'I: -57.4 kJ; II: -22.4 kJ; III: 0', 'I: -57.4 kJ; II: -22.4 kJ (against 1 atm); III: 0'],
  [107, 'unv', 'numerical', 'Sign convention check (~55 / -55 L atm)', 'V_A = 10 L, V_B = 100 L, T = 291.15 K: w = -0.08206 x 291.15 x ln(10) = -55.0 L atm'],
  [108, 'num', 10.44, 'kcal', '11.04 - 1 x 2 x 298/1000'],
  [109, 'num', 2, 'cal', 'Delta n_g = 0'],
  [110, 'num', 251.5, 'cal', 'Cv = 5.03'],
  [111, 'num', 4125, 'J', 'w = +4125 J'],
  [112, 'mcq', 'D', '(4) Zero', ''],
  [113, 'mcq', 'D', '(4) R ln 3', ''],
  [114, 'unv', 'subjective_or_mcq', 'I and III', 'I (dissolution) and III (gas mixing) increase entropy'],
  [115, 'num', 109.4, 'J/K mol', '40800 / 373 = 109.4 J/K mol'],
  [116, 'num', 21.98, 'J/K mol', '6000 / 273 = 21.98 J/K mol'],
  [117, 'unv', 'subjective_or_mcq', 'I: +84.4; II: -84.4 J/K mol', '26000/308 = 84.4 J/K mol'],
  [118, 'mcq', 'B', '(2) Increases', ''],
  [119, 'mcq', 'C', '(3)', 'a-i, b-iii, c-ii, d-iv'],
  [120, 'mcq', 'A', '(1) A, C and D', ''],
  [121, 'mcq', 'B', '(2)', 'Delta U = 0, Delta S_total != 0'],
  [122, 'mcq', 'B', '(2)', 'Delta H < 0, Delta S < 0'],
  [123, 'mcq', 'D', '(4) nR ln(Pi/Pf)', ''],
  [124, 'mcq', 'A', '(1) -PV', 'Clockwise cycle on P-V from (V,P) to (2V,2P): area = PV, net w = -PV'],
  [125, 'mcq', 'C', '(3)', 'A-P, B-Q, C-R, D-S'],
  [126, 'mcq', 'D', '(4)', 'A-Q, B-P, C-R, D-S'],
  [127, 'mcq', 'B', '(2)', 'A-S, B-R, C-Q, D-P'],
  [128, 'mcq', 'B', '(2)', ''],
  [129, 'mcq', 'B', '(2)', ''],
  [130, 'mcq', 'B', '(2)', 'Delta H < 0, Delta S > 0'],
  [131, 'num', 10.63, 'kJ', '40.63 - 300 x 0.1 = +10.63 kJ (Not spontaneous)'],
  [132, 'mcq', 'A', '(1) -600 cal', 'Delta H = -3600 cal'],
  [133, 'mcq', 'B', '(2) Delta G < 0', ''],
  [134, 'mcq', 'B', '(2) 900 K', 'Below 1000 K'],
  [135, 'mcq', 'B', '(2) 750 K', 'Delta S = -40 J/K'],
  [136, 'mcq', 'B', '(2)', 'Option (3) is also mathematically true'],
  [137, 'num', 2000, 'K', 'T > Delta H / Delta S = 400 / 0.2 = 2000 K'],
  [138, 'num', -5.74, 'kJ/mol', '-2.303 x 8.314 x 300 x log(10) / 1000 = -5.74 kJ/mol'],
  [139, 'mcq', 'B', '(2) +162.7 kJ/mol', ''],
  [140, 'mcq', 'D', '(4) NH4NO3', ''],
  [141, 'mcq', 'C', '(3) Delta U', ''],
  [142, 'mcq', 'B', '(2)', ''],
  [143, 'mcq', 'A', '(1) Zero', ''],
  [144, 'mcq', 'C', '(3) -870 kcal/mol', ''],
  [145, 'mcq', 'C', '(3) q1 + q2 + q3', ''],
  [146, 'mcq', 'B', '(2) +50', ''],
  [147, 'mcq', 'D', '(4) -325 kJ', ''],
  [148, 'mcq', 'B', '(ii) Zero', ''],
  [149, 'mcq', 'A', '(1) -108.7 kcal', ''],
  [150, 'mcq', 'D', '(4) -110.5 kJ', ''],
  [151, 'mcq', 'A', '(1) -74.8 kJ/mol', ''],
  [152, 'mcq', 'B', '(2) -1412 kJ/mol', ''],
  [153, 'mcq', 'D', '(4) 43.93', ''],
  [154, 'mcq', 'A', '(1) -1.13 kJ', ''],
  [155, 'num', -239, 'kJ/mol', '-393 - 572 + 726 = -239 kJ/mol'],
  [156, 'mcq', 'A', '(1) -122.56 kJ', ''],
  [157, 'mcq', 'D', '(4) -813.9 kJ', ''],
  [158, 'mcq', 'C', '(3) -1676 kJ/mol', ''],
  [159, 'mcq', 'C', '(3) x - y - 2z', ''],
  [160, 'mcq', 'A', '(1) -297.1 kJ', ''],
  [161, 'mcq', 'D', '(4) 1648.4 kJ', ''],
  [162, 'mcq', 'C', '(3) -395.8 kJ', ''],
  [163, 'mcq', 'A', '(1) -1065.6 kJ', ''],
  [164, 'mcq', 'C', '(3) -321.30 - 150R', 'Delta n_g = -1/2'],
  [165, 'mcq', 'B', '(2) 427 kJ/mol', ''],
  [166, 'mcq', 'A', '(1) 400 kJ/mol', ''],
  [167, 'unv', 'subjective_or_mcq', '1304 kJ; C-Cl = 326 kJ/mol', 'Atomisation = 1304 kJ; C-Cl bond enthalpy = 326 kJ/mol'],
  [168, 'mcq', 'D', '(4) -40 kcal', ''],
  [169, 'mcq', 'D', '(4)', 'x1/2 + 3x2/2 - 3x3'],
  [170, 'mcq', 'A', '(1) 184 kJ/mol', ''],
  [171, 'mcq', 'B', '(2) -0.57 kJ', ''],
  [172, 'mcq', 'C', '(3) 2.0', ''],
  [173, 'mcq', 'C', '(3) 5.3 kJ/mol', ''],
  [174, 'mcq', 'B', '(2)', ''],
  [175, 'num', 610, 'kJ/mol', '120 - 350 - 380 = -610 kJ/mol (slide prints (-) ____)'],
  [176, 'num', 82, null, '-70 - 12 = -82 -> x = 82'],
  [177, 'num', 98, 'kJ/mol', 'Calculated Delta Hf (X=X=Y) = 1190 - 1012 = 178; |178 - 80| = 98'],
  [178, 'mcq', 'C', '(3) -128.5', '-349 = x - 216 - 4.5'],
];

if (CQ_CH2_KEYS.length !== 178) {
  throw new Error(`Expected 178 keys, got ${CQ_CH2_KEYS.length}`);
}

const questions = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf8'));
const chapters = JSON.parse(fs.readFileSync(CHAPTERS_PATH, 'utf8'));
const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));

// 1. Merge split slide cq_thermodynamics_71 (options only) into cq_thermodynamics_70 (stem + graphs)
const idx70 = questions.findIndex((q) => q.id === 'cq_thermodynamics_70');
const idx71 = questions.findIndex((q) => q.id === 'cq_thermodynamics_71');

if (idx70 !== -1 && idx71 !== -1) {
  const q70 = questions[idx70];
  const q71 = questions[idx71];
  for (const url of q71.imageUrls) {
    if (!q70.imageUrls.includes(url)) q70.imageUrls.push(url);
  }
  for (const p of q71.sourcePageNumbers) {
    if (!q70.sourcePageNumbers.includes(p)) q70.sourcePageNumbers.push(p);
  }
  q70.ocrSearchText = `${q70.ocrSearchText} ${q71.ocrSearchText}`.trim();
  questions.splice(idx71, 1);
  console.log('Merged cq_thermodynamics_71 options slide into cq_thermodynamics_70.');
}

// 2. Re-index pc-thermodynamics class questions cleanly as 1..178
const thermoCqs = questions.filter(
  (q) => q.chapterId === 'pc-thermodynamics' && q.sourceKind === 'class_question'
);
if (thermoCqs.length !== 178) {
  throw new Error(`Expected 178 pc-thermodynamics CQ after merge, got ${thermoCqs.length}`);
}

thermoCqs.sort((a, b) => a.orderIndex - b.orderIndex);
const keyMap = new Map(CQ_CH2_KEYS.map((row) => [row[0], row]));

let ch2McqVerified = 0;
let ch2NumVerified = 0;
let ch2Unverified = 0;

thermoCqs.forEach((q, i) => {
  const num = i + 1;
  q.orderIndex = num;
  q.originalQuestionNumber = `Q${num}`;

  const entry = keyMap.get(num);
  if (!entry) {
    throw new Error(`Missing key entry for Thermodynamics CQ Q${num}`);
  }
  const [, kind, val, unitOrRaw, working] = entry;
  if (kind === 'mcq') {
    q.questionType = 'mcq';
    q.correctOption = val;
    q.numericAnswer = null;
    q.answerUnit = null;
    q.rawAnswerKey = unitOrRaw;
    q.verificationStatus = 'VERIFIED';
    q.solutionText = working ? `${unitOrRaw} — ${working}` : unitOrRaw;
    ch2McqVerified++;
  } else if (kind === 'num') {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error(`Invalid numeric answer for Q${num}`);
    }
    q.questionType = 'numerical';
    q.correctOption = null;
    q.numericAnswer = val;
    q.answerUnit = unitOrRaw ?? null;
    q.rawAnswerKey = unitOrRaw ? `${val} ${unitOrRaw}` : `${val}`;
    q.verificationStatus = 'VERIFIED';
    q.solutionText = working ? `${q.rawAnswerKey} — ${working}` : q.rawAnswerKey;
    ch2NumVerified++;
  } else {
    q.questionType = val;
    q.correctOption = null;
    q.numericAnswer = null;
    q.answerUnit = null;
    q.rawAnswerKey = unitOrRaw;
    q.verificationStatus = 'UNVERIFIED';
    q.solutionText = working ? `${unitOrRaw} — ${working}` : unitOrRaw;
    ch2Unverified++;
  }
});

// 3. Recompute chapter counts & extractionReport totals
for (const ch of chapters) {
  ch.classQuestionCount = questions.filter(
    (q) => q.chapterId === ch.id && q.sourceKind === 'class_question'
  ).length;
  ch.dppQuestionCount = questions.filter(
    (q) => q.chapterId === ch.id && q.sourceKind === 'dpp'
  ).length;
  for (const dpp of ch.dpps) {
    dpp.verifiedCount = questions.filter(
      (q) => q.dppId === dpp.id && q.verificationStatus === 'VERIFIED'
    ).length;
  }
}

let totalVerified = 0;
let totalUnverified = 0;
let totalSolutionsMatched = 0;
let classQuestionCount = 0;
let dppQuestionCount = 0;

for (const q of questions) {
  if (q.sourceKind === 'class_question') classQuestionCount++;
  else dppQuestionCount++;
  if (q.verificationStatus === 'VERIFIED') totalVerified++;
  else totalUnverified++;
  if (
    (q.solutionImageUrls && q.solutionImageUrls.length > 0) ||
    (q.solutionText && q.solutionText.trim().length > 0)
  ) {
    totalSolutionsMatched++;
  }
}

report.generatedAt = new Date().toISOString();
report.totalQuestions = questions.length;
report.classQuestionCount = classQuestionCount;
report.dppQuestionCount = dppQuestionCount;
report.answerKeysMatched = totalVerified;
report.questionsRequiringVerification = totalUnverified;
report.solutionsMatched = totalSolutionsMatched;
if (Array.isArray(report.byChapter)) {
  for (const chStat of report.byChapter) {
    const chQs = questions.filter((q) => q.chapterId === chStat.chapterId);
    chStat.classQuestions = chQs.filter((q) => q.sourceKind === 'class_question').length;
    chStat.dppQuestions = chQs.filter((q) => q.sourceKind === 'dpp').length;
    chStat.verifiedKeys = chQs.filter((q) => q.verificationStatus === 'VERIFIED').length;
    chStat.unverifiedKeys = chQs.length - chStat.verifiedKeys;
  }
}

fs.writeFileSync(QUESTIONS_PATH, JSON.stringify(questions, null, 2));
fs.writeFileSync(CHAPTERS_PATH, JSON.stringify(chapters, null, 2));
fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

console.log(
  JSON.stringify(
    {
      cqCh2: {
        ch2McqVerified,
        ch2NumVerified,
        ch2Unverified,
        total: ch2McqVerified + ch2NumVerified + ch2Unverified,
      },
      globalTotals: {
        totalQuestions: questions.length,
        classQuestionCount,
        dppQuestionCount,
        verified: totalVerified,
        unverified: totalUnverified,
      },
    },
    null,
    2
  )
);
