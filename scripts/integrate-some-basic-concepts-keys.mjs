import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const QUESTIONS_PATH = path.join(ROOT, 'src/data/questions.json');
const CHAPTERS_PATH = path.join(ROOT, 'src/data/chapters.json');
const REPORT_PATH = path.join(ROOT, 'src/data/extractionReport.json');

const DIGIT_TO_OPTION = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };

/**
 * Audited Q1-Q236 answer keys from:
 * public/assets/aistudio/Answer_Key_-_Some_Basic_Concepts_of_Chemistry_bb81da3c.pdf
 *
 * tuple format:
 *   [qNum, kind, value, unitOrRaw, solutionWorking]
 *   kind:
 *     'mcq' -> value is 'A' | 'B' | 'C' | 'D', unitOrRaw is rawAnswerKey string
 *     'num' -> value is number, unitOrRaw is unit string or null, solutionWorking
 *     'unv' -> value is 'mcq' | 'numerical' | 'subjective_or_mcq', unitOrRaw is rawAnswerKey string
 */
const CQ_CH1_KEYS = [
  [1, 'mcq', 'B', '(2)', 'Has mass and occupies space.'],
  [2, 'mcq', 'A', '(1) Sound', 'Sound is energy, has no mass.'],
  [3, 'mcq', 'D', '(4) 5', 'Air, Water, Wire, Sun, Phone.'],
  [4, 'mcq', 'B', '(2)', 'Intermolecular forces and thermal energy.'],
  [5, 'mcq', 'A', '(1) Solid', ''],
  [6, 'mcq', 'C', '(3) Gases', ''],
  [7, 'mcq', 'C', '(3) Both 1 and 2', ''],
  [8, 'mcq', 'B', '(2)*', 'A = heterogeneous mixtures, B = elements'],
  [9, 'mcq', 'B', '(2)', 'Both true; R does not explain A.'],
  [10, 'mcq', 'A', '(1)', 'Both statements correct.'],
  [11, 'mcq', 'B', '(2) Heterogeneous', ''],
  [12, 'mcq', 'A', '(1) 71, 104, 71', 'n = 175 - 71 = 104.'],
  [13, 'mcq', 'D', '(4) 23, 25, 27', ''],
  [14, 'mcq', 'C', '(3) 11p, 12n, 11e', 'n = 23 - 11 = 12.'],
  [15, 'mcq', 'C', '(3) Electrons', ''],
  [16, 'mcq', 'D', '(4)', 'Same mass number, different atomic number.'],
  [17, 'mcq', 'A', '(1) CO', 'Both have 14 electrons.'],
  [18, 'mcq', 'C', '(3)', 'A true (n = 7, 7 and 2, 2); R false - isotones have the SAME number of neutrons.'],
  [19, 'mcq', 'A', '(1)', 'A-IV, B-I, C-II, D-III.'],
  [20, 'mcq', 'B', '(2) 39K+, 40K+', 'Both Z = 19, both 18 e-.'],
  [21, 'mcq', 'C', '(3) Isodiaphers', '(n - p) = 1 for both.'],
  [22, 'mcq', 'D', '(4) S2-', ''],
  [23, 'mcq', 'B', '(2) 34A16', 'Per atom: Z = 16, n = 18, A = 34.'],
  [24, 'mcq', 'B', '(2) 4', 'n = 26, e = 25; (26-25)/25 x 100 = 4%.'],
  [25, 'mcq', 'A', '(1) 7 p + 10 e', ''],
  [26, 'mcq', 'A', '(1) 14', ''],
  [27, 'mcq', 'A', '(1) Same number of protons', ''],
  [28, 'mcq', 'C', '(3)', '14X6 and 14Y7 (different Z).'],
  [29, 'mcq', 'C', '(3) Na+, O2-', 'Both 10 e-.'],
  [30, 'mcq', 'D', '(4)', '4, 5, 6, 7 atoms: 1-s, 2-r, 3-q, 4-p.'],
  [31, 'unv', 'mcq', 'Figure needed', 'Graph not in the text - cannot be solved from this file.'],
  [32, 'mcq', 'C', '(3) 6, 6, 6, 4', ''],
  [33, 'mcq', 'A', '(1) 1 amu, 2 amu', ''],
  [34, 'mcq', 'B', '(2) K+, Cl-, Ca2+', 'All 18 e-.'],
  [35, 'mcq', 'C', '(3) 25', '35 + 2x/100 = 35.5'],
  [36, 'mcq', 'A', '(1) 10.81', ''],
  [37, 'mcq', 'A', '(1) 10', '24(79) + 25(21-x) + 26x = 2431 gives x = 10.'],
  [38, 'mcq', 'A', '(1) 4.8 u', '8e-24 / 1.66e-24'],
  [39, 'mcq', 'A', '(1) 25', ''],
  [40, 'mcq', 'C', '(3) 96 u', ''],
  [41, 'mcq', 'C', '(3) 9.6 x 10^-19 C', '3 ions x 2e = 6 x 1.6e-19'],
  [42, 'num', 2, null, '2A + B = A + 3B, so A = 2B.'],
  [43, 'mcq', 'B', '(2) 278 g', ''],
  [44, 'mcq', 'D', '(4) 24 g', ''],
  [45, 'mcq', 'C', '(3) 7NA/2', '0.5 mol x 7 atoms'],
  [46, 'mcq', 'D', '(4) 1.2 x 10^23', '0.1 mol x 2'],
  [47, 'mcq', 'A', '(1) Butane', '14/58 = 0.24 mol atoms (highest).'],
  [48, 'unv', 'mcq', 'Figure needed', 'Graph not in the text - use slope: atomic mass = NA x mass / atoms.'],
  [49, 'mcq', 'B', '(2) 80 amu', 'X = 2.96 x 12 = 35.52; Y = 35.52/0.444'],
  [50, 'mcq', 'B', '(2) 7 : 32', '(1/32) : (4/28)'],
  [51, 'unv', 'subjective_or_mcq', '(1) and (2)', 'Multi-correct in source: Fixed proportion; decomposable chemically.'],
  [52, 'mcq', 'B', '(2) Air', ''],
  [53, 'mcq', 'B', '(2) 480', '40 O and 48 H per formula unit.'],
  [54, 'mcq', 'B', '(2) 14', 'Per formula unit: 4 + 10.'],
  [55, 'mcq', 'B', '(2) 10, 10, 10', ''],
  [56, 'mcq', 'A', '(1) 23 amu', ''],
  [57, 'mcq', 'A', '(1) Acharya Kanda', ''],
  [58, 'mcq', 'C', '(3) Taxol and AZT', ''],
  [59, 'mcq', 'A', '(1) CFCs', ''],
  [60, 'mcq', 'D', '(4) All of the above', ''],
  [61, 'mcq', 'C', '(3) 6.022 x 10^23', ''],
  [62, 'mcq', 'B', '(2)', 'Molar mass is NOT mass of one molecule.'],
  [63, 'mcq', 'C', '(3) All of these', ''],
  [64, 'mcq', 'D', '(4) All same', ''],
  [65, 'mcq', 'B', '(2) 0.005 N0', '0.001 mol x 5'],
  [66, 'mcq', 'A', '(1) 51 g', '3 mol x 17'],
  [67, 'mcq', 'B', '(2) NA/2', ''],
  [68, 'mcq', 'D', '(4) Both N2 and CO', '0.5 mol, M = 28 (STP = 22.7 L).'],
  [69, 'mcq', 'B', '(2) 2.24 L', ''],
  [70, 'mcq', 'B', '(2) 176 g', '4 mol'],
  [71, 'mcq', 'A', '(1) 16 g O2, 14 g N2', '0.5 mol each.'],
  [72, 'mcq', 'B', '(2) 3.125 x 10^-2', '0.25 / 8'],
  [73, 'mcq', 'B', '(2) Pr', 'Lowest atomic mass (141).'],
  [74, 'unv', 'numerical', 'Structure needed', 'Structure not in the text - mass = 0.1 x molar mass of P.'],
  [75, 'mcq', 'D', '(4) 196.2 mg', '(2.8e-3 + 1.661e-3) mol x 44'],
  [76, 'mcq', 'D', '(4) 7.527 x 10^22, 0.125', 'STP = 22.7 L'],
  [77, 'mcq', 'D', '(4)', 'A-II, B-IV, C-I, D-III.'],
  [78, 'num', 5418, null, '3 mol x 3 N x 6.02e23'],
  [79, 'num', 1, null, 'n = 4/146; x = 40n = 1.096 (nearest integer = 1)'],
  [80, 'num', 2, null, '8/23 x 6.02 = 2.09 (nearest integer = 2)'],
  [81, 'mcq', 'C', '(3)', 'A + 2B = 25, A + B = 15: MA = 5e-3, MB = 10e-3 kg/mol.'],
  [82, 'mcq', 'B', '(2) 3 : 1', ''],
  [83, 'unv', 'subjective_or_mcq', 'See note', 'a) pi: exact/unlimited (as many as used); b) 16.7: 3; c) 89: 2; d) 0.0075: 2; e) 4; f) 4; g) 6000: 1; h) 18.8: 3.'],
  [84, 'mcq', 'B', '(B) (C), (D), (E) only', ''],
  [85, 'mcq', 'B', '(B) 540 and 683', ''],
  [86, 'mcq', 'C', '(C) (A), (C), (D) only', 'Each has 3.'],
  [87, 'mcq', 'B', '(B) 0.00561', '3 sig. figs.'],
  [88, 'mcq', 'B', '(B) 0.0633; 3.812 x 10^22', 'Using 22.4 L'],
  [89, 'mcq', 'D', '(D) B > A > C', 'A: 36 mol, B: 90 mol, C: 8 mol atoms.'],
  [90, 'mcq', 'C', '(3) 11', '25 cm3 x 7.9 / 108 x 6.022e23'],
  [91, 'mcq', 'A', '(A) Both correct', ''],
  [92, 'mcq', 'C', '(C)', 'R false - volume does not depend on nature of gas.'],
  [93, 'mcq', 'A', '(A) CO, CN-, NO+, C2^2-', 'All 14 e-.'],
  [94, 'mcq', 'A', '(1) 3', 'n = PV/RT = 1 mol O3.'],
  [95, 'mcq', 'B', '(2) 2M', ''],
  [96, 'mcq', 'C', '(3) p/RT', ''],
  [97, 'mcq', 'C', '(3) 1.013', ''],
  [98, 'mcq', 'D', '(4) Barometer', ''],
  [99, 'mcq', 'C', '(3) Pascal', ''],
  [100, 'mcq', 'A', '(1) 2 atm', ''],
  [101, 'mcq', 'B', '(2) 270 mL', ''],
  [102, 'mcq', 'C', '(3) 273 C', '546 K'],
  [103, 'mcq', 'C', '(3) p1V1/p2V2 = T1/T2', ''],
  [104, 'mcq', 'C', '(3) Conservation of mass', ''],
  [105, 'mcq', 'A', '(1) 4.4', ''],
  [106, 'mcq', 'A', '(1) Multiple proportions', ''],
  [107, 'mcq', 'A', '(1) CO and CO2', ''],
  [108, 'mcq', 'B', '(2)', ''],
  [109, 'mcq', 'C', '(3) CS2, CO2, SO2', ''],
  [110, 'mcq', 'D', '(4) SnCl2, SnCl4', ''],
  [111, 'mcq', 'B', '(2) Proust', ''],
  [112, 'mcq', 'D', '(4) Avogadro', ''],
  [113, 'mcq', 'D', '(4) Both (1) and (3)', ''],
  [114, 'mcq', 'D', '(4) CaCO3 decomposition', 'Involves solids.'],
  [115, 'mcq', 'C', '(3) B, C and E only', ''],
  [116, 'mcq', 'A', '(1)', 'Atoms combine in fixed, simple ratios - not any ratio.'],
  [117, 'mcq', 'D', '(4) 32.37; 22.57; 45.06', ''],
  [118, 'mcq', 'D', '(4) 8', '18x = 142'],
  [119, 'mcq', 'B', '(2) 750', '168/0.224'],
  [120, 'mcq', 'C', '(3) C6H12O6', ''],
  [121, 'mcq', 'B', '(2) 40%', ''],
  [122, 'mcq', 'A', '(1) 33.33%', ''],
  [123, 'mcq', 'A', '(1) 10', ''],
  [124, 'mcq', 'A', '(1) 1000', ''],
  [125, 'mcq', 'B', '(2) 400', ''],
  [126, 'mcq', 'D', '(4) 47.34', 'N mass = 0.0625 g'],
  [127, 'mcq', 'B', '(2) 70', ''],
  [128, 'mcq', 'A', '(1) CH3COOH and C6H12O6', 'Both CH2O empirical.'],
  [129, 'unv', 'subjective_or_mcq', 'X2Y', 'Mole ratio 5 : 2.5'],
  [130, 'unv', 'subjective_or_mcq', 'EF C3H4N; MF C6H8N2', 'EF mass 54, n = 2'],
  [131, 'mcq', 'D', '(4) NO2', ''],
  [132, 'mcq', 'A', '(1) C6H12O6', '12 H per molecule'],
  [133, 'mcq', 'D', '(4) CH2O', ''],
  [134, 'mcq', 'C', '(3) MO', ''],
  [135, 'mcq', 'C', '(3) C2H4O', 'C 24 g, H 4 g, O 16 g'],
  [136, 'mcq', 'C', '(3) C3H6O3', 'M = 90'],
  [137, 'mcq', 'B', '(2) CrO2', ''],
  [138, 'mcq', 'C', '(3) 137', 'M = 12/0.06091 - 60'],
  [139, 'mcq', 'B', '(2) 24.3', ''],
  [140, 'mcq', 'C', '(3) 8 g', ''],
  [141, 'mcq', 'D', '(4) 30', ''],
  [142, 'mcq', 'B', '(2) 640.0 g', ''],
  [143, 'mcq', 'B', '(2) 18 g', '4Al + 3O2'],
  [144, 'mcq', 'D', '(4) 188', ''],
  [145, 'mcq', 'B', '(2) C3H8 reaction', 'Unbalanced.'],
  [146, 'mcq', 'B', '(2) Law of gaseous volumes', ''],
  [147, 'mcq', 'D', '(4) Mg(CN)2', ''],
  [148, 'mcq', 'B', '(2) C2H4O2', ''],
  [149, 'mcq', 'C', '(3) I2O5', ''],
  [150, 'mcq', 'B', '(2) 1 : 16 : 2', ''],
  [151, 'mcq', 'C', '(3) 5', ''],
  [152, 'num', 225, null, '4.5/2 = 2.25 mol'],
  [153, 'num', 18, null, '5 + 2 x 6.5'],
  [154, 'mcq', 'C', '(3) 3.24 g', ''],
  [155, 'mcq', 'C', '(3) 3.0 g', ''],
  [156, 'mcq', 'C', '(3) 67200 cm3', '3 mol CO'],
  [157, 'num', 63, 'kg', '112.5 x 56/100'],
  [158, 'mcq', 'B', '(2) 84', ''],
  [159, 'mcq', 'A', '(1) 1.76 g', ''],
  [160, 'mcq', 'D', '(4) 13%', 'Pure MnO2 = 8.7 g'],
  [161, 'mcq', 'A', '(1) 66.66%', '272/408'],
  [162, 'mcq', 'B', '(2) 24', ''],
  [163, 'mcq', 'D', '(4) C4H10', ''],
  [164, 'mcq', 'A', '(1) C8H6', ''],
  [165, 'num', 8.4, 'g', '0.0575 mol x 4 x 36.5'],
  [166, 'unv', 'subjective_or_mcq', 'EF CH; M = 26 g/mol; MF C2H2', 'C 0.922 g, H 0.0767 g'],
  [167, 'num', 1143, null, '5/70 x 160'],
  [168, 'num', 30, '%', 'Overall yield: 0.6 x 0.5 = 30%'],
  [169, 'num', 530, null, '5/92 x 106 x 0.92'],
  [170, 'mcq', 'A', '(1)', 'A-Q, B-R, C-S, D-P.'],
  [171, 'mcq', 'A', '(1) 4.48 L', ''],
  [172, 'mcq', 'A', '(1) C9H8', ''],
  [173, 'num', 14, null, 'C4H10'],
  [174, 'unv', 'subjective_or_mcq', 'C4H6', 'CO2 = 33.6 mL, O2 used = 46.2 mL'],
  [175, 'unv', 'subjective_or_mcq', 'C3H8', 'O2 = 75 mL, N2 = 282 mL, CO2 = 45 mL'],
  [176, 'unv', 'subjective_or_mcq', 'CO2 0.6 L, CO 0.4 L', 'CO2 + C gives 2CO'],
  [177, 'mcq', 'D', '(4) 2.8 g', 'Only CO (0.1 mol) remains.'],
  [178, 'mcq', 'C', '(3) N2 25, H2 15, NH3 10 L', ''],
  [179, 'mcq', 'A', '(1) 50%', ''],
  [180, 'mcq', 'A', '(1) C9H8', ''],
  [181, 'mcq', 'B', '(2) Reacts completely', ''],
  [182, 'mcq', 'D', '(4) 20/3 mol', ''],
  [183, 'mcq', 'A', '(1) 1 mol HCl', ''],
  [184, 'mcq', 'D', '(4) 6.44 g', 'NO limiting'],
  [185, 'mcq', 'A', '(1) 30', 'A limiting, 2 mol D = 60 g'],
  [186, 'mcq', 'A', '(1) Mg, 0.16 g', ''],
  [187, 'mcq', 'C', '(3) A 50, B 30', ''],
  [188, 'mcq', 'A', '(1) H2 limiting', ''],
  [189, 'mcq', 'A', '(1) Al; 1.0; 1.5', ''],
  [190, 'mcq', 'A', '(1) 0.2', ''],
  [191, 'mcq', 'B', '(2) B', ''],
  [192, 'mcq', 'A', '(1) 0.29 mol', ''],
  [193, 'mcq', 'C', '(3) 9.8 and 12.6', 'B limiting'],
  [194, 'mcq', 'C', '(3) 4 mol R', ''],
  [195, 'mcq', 'C', '(3) 4.5 g', 'O2 limiting'],
  [196, 'mcq', 'B', '(2) 4 mol C', ''],
  [197, 'mcq', 'A', '(1) 0.26', ''],
  [198, 'mcq', 'C', '(3) 1/3', '9A + 8BO3; A limiting'],
  [199, 'mcq', 'A', '(1) 20', '15/75'],
  [200, 'mcq', 'A', '(1) 12.5', ''],
  [201, 'mcq', 'C', '(3) 6.66', ''],
  [202, 'mcq', 'B', '(2) 71.42%', ''],
  [203, 'mcq', 'B', '(2) 0.04', '2/(2+48)'],
  [204, 'mcq', 'A', '(1)', 'Sum of mole fractions = 1.'],
  [205, 'mcq', 'A', '(1) 27 g', ''],
  [206, 'mcq', 'B', '(2) 33.57%', '235/700'],
  [207, 'mcq', 'B', '(2) 26%', ''],
  [208, 'mcq', 'B', '(2) 250 ppm', ''],
  [209, 'mcq', 'C', '(3) 400', ''],
  [210, 'mcq', 'A', '(1) mol kg^-1', ''],
  [211, 'mcq', 'B', '(2) 0.56 m', ''],
  [212, 'mcq', 'A', '(1) 0.04 m', ''],
  [213, 'mcq', 'A', '(1) 13.8', '0.2/(0.8 x 18/1000)'],
  [214, 'mcq', 'C', '(3) Molarity', ''],
  [215, 'mcq', 'A', '(1) 0.002 M', ''],
  [216, 'mcq', 'B', '(2) 125 mL', ''],
  [217, 'mcq', 'B', '(2) 0.5 M', ''],
  [218, 'mcq', 'B', '(2) 0.005 M', ''],
  [219, 'mcq', 'C', '(3) 20', ''],
  [220, 'mcq', 'C', '(3) 10 M', ''],
  [221, 'mcq', 'A', '(1) 1.22', ''],
  [222, 'mcq', 'B', '(2) 2.49 M', ''],
  [223, 'mcq', 'C', '(3) 10.545 g', 'HCl limiting'],
  [224, 'num', 24, null, '0.096 g = 0.004 mol'],
  [225, 'num', 1, 'M', '0.0202 mol / 0.020 L'],
  [226, 'num', 24, null, 'Equivalent weight = 2.4 / 0.1 = 24'],
  [227, 'num', 39, null, 'Metal mass = 74.5 - 35.5 = 39'],
  [228, 'mcq', 'A', '(1)', 'B1/(B2 - B1) x 35.5'],
  [229, 'num', 24, null, 'Equivalent weight = 2.4 / 0.1 = 24'],
  [230, 'num', 39, null, 'Metal mass = 74.5 - 35.5 = 39'],
  [231, 'mcq', 'A', '(1)', ''],
  [232, 'num', 640, 'g', '1 mol S8 -> 8 mol SO2 -> 8 mol SO3 = 640 g'],
  [233, 'mcq', 'D', '(4) 1.68 L', '0.075 mol CO'],
  [234, 'mcq', 'D', '(4) 4 mol Ca', ''],
  [235, 'mcq', 'B', '(2) 2', 'Dulong-Petit: 6.4/3.2'],
  [236, 'unv', 'subjective_or_mcq', 'See note', 'AgNO3, Na3PO4, Mg3N2, Ca3P2, NH4NO3, NaHSO4, K2Cr2O7, Cu2C2O4, Fe2(C2O4)3, Al2(SO4)3'],
];

const questions = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf8'));
const chapters = JSON.parse(fs.readFileSync(CHAPTERS_PATH, 'utf8'));
const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));

if (CQ_CH1_KEYS.length !== 236) {
  throw new Error(`Expected 236 keys, got ${CQ_CH1_KEYS.length}`);
}

const keyMap = new Map(CQ_CH1_KEYS.map((row) => [row[0], row]));

let cqMcqVerified = 0;
let cqNumVerified = 0;
let cqUnverified = 0;

for (const q of questions) {
  if (q.chapterId === 'pc-some-basic-concepts' && q.sourceKind === 'class_question') {
    const entry = keyMap.get(q.orderIndex);
    if (!entry) {
      throw new Error(`Missing key entry for CQ orderIndex ${q.orderIndex} (${q.id})`);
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
      cqMcqVerified++;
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
      cqNumVerified++;
    } else {
      q.questionType = val;
      q.correctOption = null;
      q.numericAnswer = null;
      q.answerUnit = null;
      q.rawAnswerKey = unitOrRaw;
      q.verificationStatus = 'UNVERIFIED';
      q.solutionText = working ? `${unitOrRaw} — ${working}` : unitOrRaw;
      cqUnverified++;
    }
  }

  // Upgrade the 2 numerical-answer DPP questions that previously lacked numericAnswer field
  if (q.id === 'dpp_thermodynamics_dpp-of-lec-13_q2') {
    q.questionType = 'numerical';
    q.correctOption = null;
    q.numericAnswer = 192.5;
    q.answerUnit = 'kJ/mol';
    q.rawAnswerKey = '192.5';
    q.verificationStatus = 'VERIFIED';
  }
  if (q.id === 'dpp_solutions_dpp-of-lec-01_q28') {
    q.questionType = 'numerical';
    q.correctOption = null;
    q.numericAnswer = 18;
    q.answerUnit = '× 10⁻³';
    q.rawAnswerKey = '18';
    q.verificationStatus = 'VERIFIED';
  }
}

// Recompute chapter DPP verifiedCount + extractionReport totals
for (const ch of chapters) {
  for (const dpp of ch.dpps) {
    dpp.verifiedCount = questions.filter(
      (q) => q.dppId === dpp.id && q.verificationStatus === 'VERIFIED'
    ).length;
  }
}

let totalVerified = 0;
let totalUnverified = 0;
let totalSolutionsMatched = 0;

for (const q of questions) {
  if (q.verificationStatus === 'VERIFIED') totalVerified++;
  else totalUnverified++;
  if ((q.solutionImageUrls && q.solutionImageUrls.length > 0) || (q.solutionText && q.solutionText.trim().length > 0)) {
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
      cqCh1: { cqMcqVerified, cqNumVerified, cqUnverified, total: cqMcqVerified + cqNumVerified + cqUnverified },
      globalTotals: {
        totalQuestions: questions.length,
        verified: totalVerified,
        unverified: totalUnverified,
        dppVerified: questions.filter((q) => q.sourceKind === 'dpp' && q.verificationStatus === 'VERIFIED').length,
        dppTotal: questions.filter((q) => q.sourceKind === 'dpp').length,
      },
    },
    null,
    2
  )
);
