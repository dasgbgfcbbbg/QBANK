import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const QUESTIONS_PATH = path.join(ROOT, 'src/data/questions.json');
const CHAPTERS_PATH = path.join(ROOT, 'src/data/chapters.json');
const REPORT_PATH = path.join(ROOT, 'src/data/extractionReport.json');

/**
 * Audited Q1-Q101 answer keys for Chemical Equilibrium from:
 * public/assets/aistudio/Answer_Key_-_Chemical_Equilibrium_97841329.pdf
 * plus direct visual verification of slides q3, q5, q9, q20, q23, q39, q43, q58, q87.
 *
 * tuple: [qNum, kind, value, unitOrRaw, solutionWorking]
 */
const CQ_CH3_KEYS = [
  [1, 'mcq', 'C', '(3)', 'Rates of opposite reactions become equal.'],
  [2, 'mcq', 'D', '(4)', 'Forward rate = reverse rate.'],
  [3, 'mcq', 'C', '(3)', 'H2 and I2 decrease from initial values while HI starts at 0 and increases until equilibrium lines flatten.'],
  [4, 'mcq', 'C', '(3)', 'Statements 1, 2, 4 are correct; 3 is wrong.'],
  [5, 'mcq', 'D', '(4)', 'Forward rate (a) decreases and reverse rate (b) increases until both become equal at equilibrium.'],
  [6, 'mcq', 'A', '(1) 0.1', '0.01 mol / 0.1 L'],
  [7, 'mcq', 'A', '(1)', 'Both true; R explains A.'],
  [8, 'mcq', 'B', '(2) 2.92', 'K = kf/kb'],
  [9, 'mcq', 'B', '(2)*', 'Kc = [N2O][H2O]^3 / ([NH3]^2[O2]^2) — confirmed at option (2) on slide.'],
  [10, 'mcq', 'A', '(1) 0.089', '(0.4)^2(0.2)/(0.6)^2'],
  [11, 'mcq', 'A', '(1) 64', '0.8^2/(0.1 x 0.1)'],
  [12, 'mcq', 'C', '(3) 0.04', '(0.02)(0.02)/0.01'],
  [13, 'mcq', 'C', '(3) 0.358 M', 'sqrt(2.37e-3 x 2 x 27)'],
  [14, 'num', 1, 'mol/L', '0.5 mol / 0.5 L = 1 mol/L'],
  [15, 'mcq', 'B', '(2) 1', 'Pure solid = 1'],
  [16, 'mcq', 'C', '(3) 1.12 x 10^-3', ''],
  [17, 'mcq', 'C', '(3) 0.016', '(0.1)^2(0.4)/(0.5)^2'],
  [18, 'mcq', 'C', '(3) 8.0', '4^2/2'],
  [19, 'mcq', 'D', '(4) 9', '0.36/0.04'],
  [20, 'mcq', 'A', '(1) 1/RT', 'Delta n = -1; option (1) on slide is 1/RT.'],
  [21, 'mcq', 'A', '(1) Kp > Kc', 'Delta n = +1'],
  [22, 'mcq', 'A', '(1)', '2SO3 to 2SO2 + O2, Delta n = +1'],
  [23, 'mcq', 'D', '(4)*', 'Kc = 0.5/(1000R) = 5 x 10^-4 R^-1 (printed exponent on slide option (4) is -5).'],
  [24, 'mcq', 'A', '(1)', 'Delta n = +1'],
  [25, 'mcq', 'C', '(3) H2 + Cl2 to 2HCl', 'Delta n = 0'],
  [26, 'mcq', 'B', '(2)', 'Delta n = -3'],
  [27, 'mcq', 'D', '(4) K remains same', ''],
  [28, 'mcq', 'C', '(3) 0.143', '1/sqrt(49)'],
  [29, 'mcq', 'C', '(3) K2 = K1^-3', ''],
  [30, 'mcq', 'D', '(4) K2/K1', ''],
  [31, 'mcq', 'C', '(3) 4 x 10^4', 'Catalyst does not change K.'],
  [32, 'mcq', 'B', '(2) Equilibrium', ''],
  [33, 'mcq', 'C', '(3) 24.36 K', 'Kc = KpRT, RT = 2'],
  [34, 'mcq', 'D', '(4) 48', '2 x 4 x 6'],
  [35, 'mcq', 'B', '(2) 54.76', '7.4^2'],
  [36, 'mcq', 'C', '(3) 16', 'K depends only on temperature.'],
  [37, 'mcq', 'A', '(1) (conc)^1', 'Delta n = +1'],
  [38, 'mcq', 'B', '(2) atm^2', 'Delta n = +2'],
  [39, 'mcq', 'C', '(3) 1/Kp^2', 'Reverse and doubled -> 1/Kp^2 at option (3) on slide.'],
  [40, 'mcq', 'D', '(4)', 'A false, R true'],
  [41, 'mcq', 'A', '(1)', 'Helps attain equilibrium sooner.'],
  [42, 'mcq', 'B', '(2) 4 mol/L', ''],
  [43, 'unv', 'mcq', 'Stoichiometry / count ambiguous', 'Diagram shows 6 squares (A) and 11 circles (B) without stoichiometry coefficient specified.'],
  [44, 'mcq', 'C', '(3) Kc = Kp(RT)^1/2', 'Delta n = -1/2'],
  [45, 'mcq', 'B', '(2)', '1; 24.62; 1.65 x 10^-3 (Delta n = 0, +1, -2).'],
  [46, 'unv', 'subjective_or_mcq', '34.6 kJ/mol; K = 2.52', 'ln(1.26/0.63) with T = 1000 and 1200 K; then T = 1500 K.'],
  [47, 'num', 16, 'atm', 'Kp = p^(1/2) = 4 -> p(O2) = 16 atm'],
  [48, 'num', 4, null, 'K2 K3^3 / K1 = 4 x 10^-33'],
  [49, 'num', 2, null, '(1 / 2e15)^(1/2) = 2.2 x 10^-8 -> nearest integer 2'],
  [50, 'num', 2, null, '0.492 / (0.082 x 300) = 0.02 = 2 x 10^-2'],
  [51, 'num', 354, 'K', 'RT = Kp / Kc = 600.1 / 20.4 = 29.42 -> T = 354 K'],
  [52, 'num', 163, 'kJ', '-RT ln K, K = 2.47e-29 -> +163 kJ'],
  [53, 'mcq', 'C', '(3) Mostly products', ''],
  [54, 'mcq', 'A', '(1) NO2', 'Smallest decomposition K.'],
  [55, 'unv', 'subjective_or_mcq', 'Backward', 'Q = 1 > Kc'],
  [56, 'unv', 'subjective_or_mcq', 'Backward', 'Q = 0.05 > K = 0.0032, so reaction moves to reactants.'],
  [57, 'mcq', 'B', '(2) Q < Kp', ''],
  [58, 'unv', 'mcq', 'Ambiguous prompt/options on slide', 'Slide asks "number of statement/s true" with 4 sentence options where both (2) and (3) are true.'],
  [59, 'num', 6, 'kJ/mol', 'K = 10; -8.3 x 300 x 2.3 = -5.7 kJ -> (-) 6 kJ/mol (nearest integer)'],
  [60, 'mcq', 'D', '(4) 0.01', ''],
  [61, 'mcq', 'A', '(1)', '[FeSCN^2+]/([Fe^3+][SCN-])'],
  [62, 'num', 416.7, null, '(1.5e-2)^2 / (2e-2 x (3e-2)^3) = 416.7 (about 417)'],
  [63, 'num', 172, null, 'In kPa^-1: 43^2 / (45^2 x 0.53) = 1.72 = 172 x 10^-2'],
  [64, 'num', 1, null, 'Kp(RT)^(1/2) = 9.9e12 ~ 1 x 10^13 at 300 K'],
  [65, 'num', 2, null, '47.9 / (0.083 x 288) = 2.00'],
  [66, 'mcq', 'D', '(4) 1/8', '(1/64)^(1/2)'],
  [67, 'mcq', 'B', '(2) K1K2', ''],
  [68, 'mcq', 'C', '(3) 10^25', '10^129 / (10^52)^2'],
  [69, 'mcq', 'A', '(1)', 'Delta G° < 0 means K > 1.'],
  [70, 'unv', 'subjective_or_mcq', '[CO2] = [H2] = 0.067 M; [CO] = [H2O] = 0.033 M', 'x/(0.1 - x) = 2.06'],
  [71, 'mcq', 'A', '(1) 4', ''],
  [72, 'unv', 'subjective_or_mcq', 'PCl5 1.41 mol; PCl3 = Cl2 = 1.59 mol', 'x^2/(3 - x) = 1.8'],
  [73, 'unv', 'subjective_or_mcq', '[N2O] = 6.6 x 10^-21 M; [N2] = 0.0482 M; [O2] = 0.0933 M', 'N2 and O2 essentially unchanged'],
  [74, 'num', 1, null, 'H2 = I2 = 3 mol -> Kc = 3^2 / (3 x 3) = 1'],
  [75, 'unv', 'subjective_or_mcq', 'p(CO) = 0.665 bar; p(CO2) = 0.148 bar', '4x^2 + 3x - 1.44 = 0'],
  [76, 'mcq', 'B', '(2) 1.8 atm', '0.6^2/0.2'],
  [77, 'num', 2, null, 'Kp = 1.93 -> nearest integer 2'],
  [78, 'unv', 'subjective_or_mcq', 'NO = 0.0352 mol; Br2 = 0.0178 mol', ''],
  [79, 'mcq', 'B', '(2) 0.06 mol', ''],
  [80, 'mcq', 'D', '(4) 4', ''],
  [81, 'mcq', 'C', '(3) 0.05', 'A = 1.25, B = 2.0, C = 0.5 M'],
  [82, 'mcq', 'A', '(1) 75', '1.62^2/(0.19 x 0.57^3)'],
  [83, 'mcq', 'B', '(2) 0.2', ''],
  [84, 'mcq', 'B', '(2) 6', '4(1 + 0.5)'],
  [85, 'mcq', 'A', '(1) 2.4', ''],
  [86, 'mcq', 'A', '(1) 0.25', ''],
  [87, 'mcq', 'C', '(3) P/3', 'Kp = P/3, shown at option (3) on slide.'],
  [88, 'mcq', 'D', '(4)', 'alpha^(3/2) p^(1/2) / ((1 - alpha)(2 + alpha)^(1/2))'],
  [89, 'num', 12, null, '3 x 4 = 12'],
  [90, 'mcq', 'B', '(2) 15%', '92/80 - 1'],
  [91, 'mcq', 'C', '(3) 0.80', '104.25/57.9 - 1'],
  [92, 'unv', 'subjective_or_mcq', 'See note', '(a) add H2: forward; (b) add CH3OH: backward; (c) remove CO: backward; (d) remove CH3OH: forward.'],
  [93, 'unv', 'subjective_or_mcq', 'See note', 'Kc = [PCl3][Cl2]/[PCl5]; reverse Kc = 120.5; no change on adding PCl5 or raising pressure; Kc increases with temperature.'],
  [94, 'unv', 'subjective_or_mcq', 'See note', 'Kp = p(CO)p(H2)^3/(p(CH4)p(H2O)). (i) Pressure up: shifts backward, Kp same. (ii) Temperature up: shifts forward, Kp increases. (iii) Catalyst: no change.'],
  [95, 'unv', 'subjective_or_mcq', 'See note', '(a) backward; (b) none (Delta n = 0); (c) backward; (d) forward; (e) backward; (f) backward.'],
  [96, 'mcq', 'A', '(1) Increase', ''],
  [97, 'mcq', 'A', '(1) H2 + I2 to 2HI', 'Delta n = 0'],
  [98, 'num', 3, null, 'Higher pressure, more SO2, more O2 (3 factors)'],
  [99, 'mcq', 'B', '(2) Cl2 will decrease', 'Volume rises, equilibrium shifts forward, but all concentrations fall.'],
  [100, 'mcq', 'B', '(2) Increase in pressure', ''],
  [101, 'mcq', 'A', '(1) Kp > K\'p', 'Taking T1 < T2'],
];

if (CQ_CH3_KEYS.length !== 101) {
  throw new Error(`Expected 101 keys, got ${CQ_CH3_KEYS.length}`);
}

const questions = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf8'));
const chapters = JSON.parse(fs.readFileSync(CHAPTERS_PATH, 'utf8'));
const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));

const eqCqs = questions.filter(
  (q) => q.chapterId === 'pc-chemical-equilibrium' && q.sourceKind === 'class_question'
);
if (eqCqs.length !== 101) {
  throw new Error(`Expected 101 pc-chemical-equilibrium CQ, got ${eqCqs.length}`);
}

const keyMap = new Map(CQ_CH3_KEYS.map((row) => [row[0], row]));

let ch3McqVerified = 0;
let ch3NumVerified = 0;
let ch3Unverified = 0;

for (const q of eqCqs) {
  const entry = keyMap.get(q.orderIndex);
  if (!entry) {
    throw new Error(`Missing key entry for Chemical Equilibrium CQ orderIndex ${q.orderIndex}`);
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
    ch3McqVerified++;
  } else if (kind === 'num') {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error(`Invalid numeric answer for Q${q.orderIndex}`);
    }
    q.questionType = 'numerical';
    q.correctOption = null;
    q.numericAnswer = val;
    q.answerUnit = unitOrRaw ?? null;
    q.rawAnswerKey = unitOrRaw ? `${val} ${unitOrRaw}` : `${val}`;
    q.verificationStatus = 'VERIFIED';
    q.solutionText = working ? `${q.rawAnswerKey} — ${working}` : q.rawAnswerKey;
    ch3NumVerified++;
  } else {
    q.questionType = val;
    q.correctOption = null;
    q.numericAnswer = null;
    q.answerUnit = null;
    q.rawAnswerKey = unitOrRaw;
    q.verificationStatus = 'UNVERIFIED';
    q.solutionText = working ? `${unitOrRaw} — ${working}` : unitOrRaw;
    ch3Unverified++;
  }
}

let totalVerified = 0;
let totalUnverified = 0;
let totalSolutionsMatched = 0;

for (const q of questions) {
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
report.answerKeysMatched = totalVerified;
report.questionsRequiringVerification = totalUnverified;
report.solutionsMatched = totalSolutionsMatched;
if (Array.isArray(report.byChapter)) {
  for (const chStat of report.byChapter) {
    const chQs = questions.filter((q) => q.chapterId === chStat.chapterId);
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
      cqCh3: {
        ch3McqVerified,
        ch3NumVerified,
        ch3Unverified,
        total: ch3McqVerified + ch3NumVerified + ch3Unverified,
      },
      globalTotals: {
        totalQuestions: questions.length,
        verified: totalVerified,
        unverified: totalUnverified,
      },
    },
    null,
    2
  )
);
