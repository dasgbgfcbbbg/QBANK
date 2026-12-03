import type { CalcDifficulty, CalcProblem, CalcSubject } from '../types/domain';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function roundSig(num: number, decimals = 3): number {
  const factor = Math.pow(10, decimals);
  return Math.round(num * factor) / factor;
}

type ProblemFactory = (difficulty: CalcDifficulty) => CalcProblem;

const PHYSICS_FACTORIES: ProblemFactory[] = [
  // 1. Kinematics: Stopping distance / deceleration
  (diff) => {
    const uKmh = diff === 1 ? pick([36, 54, 72]) : diff === 2 ? pick([54, 72, 90, 108]) : pick([72, 90, 108, 126]);
    const uMs = (uKmh * 5) / 18;
    const decel = diff === 1 ? pick([2, 4, 5]) : pick([2.5, 4, 5, 6]);
    const s = roundSig((uMs * uMs) / (2 * decel), 2);
    return {
      id: `calc_phy_kin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physics',
      topic: 'Kinematics',
      difficulty: diff,
      promptLatex: `A car moving on a straight road at $${uKmh}\\text{ km/h}$ brakes uniformly with retardation $${decel}\\text{ m/s}^2$. Calculate the stopping distance before it comes to rest.`,
      promptPlain: `Car moving at ${uKmh} km/h brakes uniformly with retardation ${decel} m/s^2. Find stopping distance.`,
      unit: 'm',
      expectedValue: s,
      tolerancePct: 1.5,
      significantHint: 'Convert km/h to m/s first',
      stepsLatex: [
        `u = ${uKmh} \\times \\frac{5}{18} = ${roundSig(uMs, 2)}\\text{ m/s}`,
        `v^2 = u^2 - 2as \\implies 0 = (${roundSig(uMs, 2)})^2 - 2(${decel})s`,
        `s = \\frac{${roundSig(uMs * uMs, 2)}}{${2 * decel}} = ${s}\\text{ m}`,
      ],
    };
  },

  // 2. Projectile motion: Range or Max Height
  (diff) => {
    const u = diff === 1 ? pick([20, 30, 40]) : pick([25, 35, 40, 50]);
    const angle = diff === 1 ? 30 : pick([30, 37, 45, 53, 60]);
    const g = 10;
    const sinMap: Record<number, number> = { 30: 0.5, 37: 0.6, 45: Math.SQRT1_2, 53: 0.8, 60: Math.sqrt(3) / 2 };
    const cosMap: Record<number, number> = { 30: Math.sqrt(3) / 2, 37: 0.8, 45: Math.SQRT1_2, 53: 0.6, 60: 0.5 };
    const sinA = sinMap[angle];
    const cosA = cosMap[angle];
    if (diff >= 2) {
      const range = roundSig((u * u * 2 * sinA * cosA) / g, 2);
      return {
        id: `calc_phy_proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject: 'Physics',
        topic: 'Projectile Motion',
        difficulty: diff,
        promptLatex: `A projectile is launched with speed $${u}\\text{ m/s}$ at an angle $${angle}^\\circ$ above horizontal ($g = 10\\text{ m/s}^2$). Calculate its horizontal range.`,
        promptPlain: `Projectile launched at ${u} m/s at ${angle} deg (g=10). Find horizontal range.`,
        unit: 'm',
        expectedValue: range,
        tolerancePct: 2,
        significantHint: 'Answer in meters (m)',
        stepsLatex: [
          `R = \\frac{u^2 \\sin(2\\theta)}{g} = \\frac{2 u^2 \\sin\\theta \\cos\\theta}{g}`,
          `R = \\frac{2 \\times ${u}^2 \\times ${roundSig(sinA, 3)} \\times ${roundSig(cosA, 3)}}{10} = ${range}\\text{ m}`,
        ],
      };
    }
    const hMax = roundSig((u * u * sinA * sinA) / (2 * g), 2);
    return {
      id: `calc_phy_projh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physics',
      topic: 'Projectile Motion',
      difficulty: diff,
      promptLatex: `A ball is thrown at $${u}\\text{ m/s}$ at $${angle}^\\circ$ to the horizontal ($g = 10\\text{ m/s}^2$). Find the maximum height reached.`,
      promptPlain: `Ball thrown at ${u} m/s at ${angle} deg (g=10). Find max height.`,
      unit: 'm',
      expectedValue: hMax,
      tolerancePct: 1.5,
      significantHint: 'Answer in meters (m)',
      stepsLatex: [
        `H_{\\max} = \\frac{u^2 \\sin^2\\theta}{2g} = \\frac{${u}^2 \\times (${roundSig(sinA, 2)})^2}{20} = ${hMax}\\text{ m}`,
      ],
    };
  },

  // 3. Work, Energy & Power: Water Pump
  (diff) => {
    const massKg = diff === 1 ? pick([120, 180, 240]) : pick([300, 450, 600, 750]);
    const heightM = diff === 1 ? pick([10, 15, 20]) : pick([12, 18, 25, 30]);
    const timeSec = pick([10, 15, 20, 30]);
    const effPct = diff <= 2 ? 100 : pick([60, 75, 80]);
    const g = 10;
    const outputPower = (massKg * g * heightM) / timeSec;
    const inputPowerW = roundSig(outputPower / (effPct / 100), 1);
    return {
      id: `calc_phy_wep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physics',
      topic: 'Work, Energy & Power',
      difficulty: diff,
      promptLatex:
        effPct === 100
          ? `A pump lifts $${massKg}\\text{ kg}$ of water through a vertical height of $${heightM}\\text{ m}$ in $${timeSec}\\text{ s}$ ($g = 10\\text{ m/s}^2$). Calculate the useful power delivered by the pump.`
          : `A motor pump with $${effPct}\\%$ efficiency lifts $${massKg}\\text{ kg}$ of water to a height of $${heightM}\\text{ m}$ in $${timeSec}\\text{ s}$ ($g = 10\\text{ m/s}^2$). Calculate the input electrical power drawn.`,
      promptPlain: `Pump lifts ${massKg} kg by ${heightM} m in ${timeSec} s at ${effPct}% efficiency. Find power in W.`,
      unit: 'W',
      expectedValue: inputPowerW,
      tolerancePct: 1.5,
      significantHint: 'Answer in Watts (W)',
      stepsLatex: [
        `P_{\\text{out}} = \\frac{mgh}{t} = \\frac{${massKg} \\times 10 \\times ${heightM}}{${timeSec}} = ${roundSig(outputPower, 1)}\\text{ W}`,
        effPct === 100
          ? `P = ${inputPowerW}\\text{ W}`
          : `P_{\\text{in}} = \\frac{P_{\\text{out}}}{\\eta} = \\frac{${roundSig(outputPower, 1)}}{${effPct / 100}} = ${inputPowerW}\\text{ W}`,
      ],
    };
  },

  // 4. Current Electricity: Resistors + Power
  (diff) => {
    const r1 = pick([4, 6, 8, 12]);
    const r2 = pick([4, 6, 12, 24]);
    const rSeries = diff === 1 ? 0 : pick([2, 3, 4]);
    const voltage = pick([12, 18, 24, 36]);
    const rParallel = (r1 * r2) / (r1 + r2);
    const rTotal = rParallel + rSeries;
    const current = roundSig(voltage / rTotal, 3);
    const power = roundSig((voltage * voltage) / rTotal, 2);
    const askPower = diff >= 2;
    return {
      id: `calc_phy_curr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physics',
      topic: 'Current Electricity',
      difficulty: diff,
      promptLatex:
        rSeries === 0
          ? `Two resistors $R_1 = ${r1}\\,\\Omega$ and $R_2 = ${r2}\\,\\Omega$ are connected in parallel across a $${voltage}\\text{ V}$ ideal battery. Find the total current drawn from the battery.`
          : `Resistors $R_1 = ${r1}\\,\\Omega$ and $R_2 = ${r2}\\,\\Omega$ are connected in parallel, and this combination is in series with $R_s = ${rSeries}\\,\\Omega$ across a $${voltage}\\text{ V}$ ideal source. ${askPower ? 'Calculate total power dissipated in the circuit.' : 'Find the total circuit current.'}`,
      promptPlain: `R1=${r1}, R2=${r2} parallel (+ Rs=${rSeries}) across ${voltage}V. Find ${askPower ? 'power (W)' : 'current (A)'}.`,
      unit: askPower ? 'W' : 'A',
      expectedValue: askPower ? power : current,
      tolerancePct: 1.5,
      significantHint: askPower ? 'Answer in Watts (W)' : 'Answer in Amperes (A)',
      stepsLatex: [
        `R_p = \\frac{${r1} \\times ${r2}}{${r1} + ${r2}} = ${roundSig(rParallel, 3)}\\,\\Omega`,
        ...(rSeries > 0 ? [`R_{\\text{eq}} = R_p + R_s = ${roundSig(rTotal, 3)}\\,\\Omega`] : []),
        askPower
          ? `P = \\frac{V^2}{R_{\\text{eq}}} = \\frac{${voltage}^2}{${roundSig(rTotal, 3)}} = ${power}\\text{ W}`
          : `I = \\frac{V}{R_{\\text{eq}}} = \\frac{${voltage}}{${roundSig(rTotal, 3)}} = ${current}\\text{ A}`,
      ],
    };
  },

  // 5. Electrostatics: Capacitors Energy Stored
  (diff) => {
    const c1 = pick([2, 3, 4, 6]);
    const c2 = pick([3, 4, 6, 12]);
    const v = pick([10, 20, 50, 100]);
    const inSeries = diff >= 2;
    const cEq = inSeries ? (c1 * c2) / (c1 + c2) : c1 + c2; // in uF
    const energyMj = roundSig(0.5 * cEq * v * v * 1e-3, 3); // mJ
    return {
      id: `calc_phy_cap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physics',
      topic: 'Electrostatics & Capacitance',
      difficulty: diff,
      promptLatex: `Two capacitors $C_1 = ${c1}\\,\\mu\\text{F}$ and $C_2 = ${c2}\\,\\mu\\text{F}$ are connected in ${inSeries ? 'series' : 'parallel'} across a $${v}\\text{ V}$ DC supply. Calculate the total electrostatic energy stored in millijoules ($\\text{mJ}$).`,
      promptPlain: `C1=${c1} uF, C2=${c2} uF in ${inSeries ? 'series' : 'parallel'} across ${v} V. Find energy in mJ.`,
      unit: 'mJ',
      expectedValue: energyMj,
      tolerancePct: 1.5,
      significantHint: '1 uF = 10^-6 F; answer in mJ (10^-3 J)',
      stepsLatex: [
        inSeries
          ? `C_{\\text{eq}} = \\frac{${c1} \\times ${c2}}{${c1} + ${c2}} = ${roundSig(cEq, 3)}\\,\\mu\\text{F}`
          : `C_{\\text{eq}} = ${c1} + ${c2} = ${roundSig(cEq, 3)}\\,\\mu\\text{F}`,
        `U = \\frac{1}{2} C_{\\text{eq}} V^2 = 0.5 \\times ${roundSig(cEq, 3)} \\times 10^{-6} \\times ${v}^2 = ${energyMj}\\text{ mJ}`,
      ],
    };
  },

  // 6. Ray Optics: Thin Lens Image Distance
  (diff) => {
    const f = pick([10, 12, 15, 20]);
    const uMag = diff === 1 ? pick([20, 30, 60]) : pick([18, 24, 25, 40, 45]);
    const safeU = uMag === f ? f + 10 : uMag;
    const v = roundSig((f * -safeU) / (-safeU + f), 2);
    return {
      id: `calc_phy_opt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physics',
      topic: 'Ray Optics',
      difficulty: diff,
      promptLatex: `An object is placed at a distance of $${safeU}\\text{ cm}$ in front of a convex lens of focal length $+${f}\\text{ cm}$. Calculate the image position $v$ (in cm, using sign convention).`,
      promptPlain: `Object at u=-${safeU} cm from convex lens f=+${f} cm. Find image distance v in cm.`,
      unit: 'cm',
      expectedValue: v,
      tolerancePct: 1.5,
      significantHint: 'Include sign if virtual (-)',
      stepsLatex: [
        `\\frac{1}{v} - \\frac{1}{u} = \\frac{1}{f} \\implies \\frac{1}{v} = \\frac{1}{${f}} + \\frac{1}{-${safeU}}`,
        `v = \\frac{${f} \\times (-${safeU})}{-${safeU} + ${f}} = ${v}\\text{ cm}`,
      ],
    };
  },

  // 7. Modern Physics: Photoelectric Effect / Nuclear Decay
  (diff) => {
    if (diff <= 2) {
      const lambdaNm = pick([200, 250, 310, 400]);
      const phi = pick([1.5, 2.0, 2.1, 2.5]);
      const ePhoton = 1240 / lambdaNm;
      const kMax = roundSig(ePhoton - phi, 2);
      if (kMax > 0.1) {
        return {
          id: `calc_phy_mod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          subject: 'Physics',
          topic: 'Dual Nature & Photoelectric Effect',
          difficulty: diff,
          promptLatex: `Monochromatic light of wavelength $\\lambda = ${lambdaNm}\\text{ nm}$ strikes a metal surface of work function $\\phi_0 = ${phi}\\text{ eV}$ ($hc = 1240\\text{ eV}\\cdot\\text{nm}$). Calculate the stopping potential $V_0$ in volts.`,
          promptPlain: `Light lambda=${lambdaNm} nm hits metal work function ${phi} eV (hc=1240 eV.nm). Find stopping potential in V.`,
          unit: 'V',
          expectedValue: kMax,
          tolerancePct: 2,
          significantHint: 'Stopping potential in V equals K_max in eV',
          stepsLatex: [
            `E = \\frac{hc}{\\lambda} = \\frac{1240}{${lambdaNm}} = ${roundSig(ePhoton, 3)}\\text{ eV}`,
            `eV_0 = E - \\phi_0 = ${roundSig(ePhoton, 3)} - ${phi} = ${kMax}\\text{ eV} \\implies V_0 = ${kMax}\\text{ V}`,
          ],
        };
      }
    }
    const tHalf = pick([4, 6, 8, 10]);
    const nHalf = pick([2, 3, 4]);
    const totalT = tHalf * nHalf;
    const initMass = pick([80, 128, 160, 320]);
    const remMass = roundSig(initMass / Math.pow(2, nHalf), 2);
    return {
      id: `calc_phy_nuc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physics',
      topic: 'Nuclear Physics',
      difficulty: diff,
      promptLatex: `A radioactive sample of initial mass $${initMass}\\text{ mg}$ has a half-life of $${tHalf}\\text{ days}$. What mass of the sample remains undecayed after $${totalT}\\text{ days}$?`,
      promptPlain: `Initial mass ${initMass} mg, half-life ${tHalf} days. Mass remaining after ${totalT} days?`,
      unit: 'mg',
      expectedValue: remMass,
      tolerancePct: 1,
      significantHint: 'Answer in milligrams (mg)',
      stepsLatex: [
        `n = \\frac{t}{T_{1/2}} = \\frac{${totalT}}{${tHalf}} = ${nHalf}`,
        `m = \\frac{m_0}{2^n} = \\frac{${initMass}}{2^{${nHalf}}} = ${remMass}\\text{ mg}`,
      ],
    };
  },

  // 8. Gravitation: Variation of g with altitude
  (diff) => {
    const hRatio = diff === 1 ? 1 : pick([0.5, 1, 2, 3]);
    const gSurface = 9.8;
    const gAtH = roundSig(gSurface / Math.pow(1 + hRatio, 2), 2);
    return {
      id: `calc_phy_grav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physics',
      topic: 'Gravitation',
      difficulty: diff,
      promptLatex: `Taking surface acceleration due to gravity $g = 9.8\\text{ m/s}^2$, calculate the value of $g'$ at an altitude $h = ${hRatio}R$ above Earth's surface (where $R$ is Earth's radius).`,
      promptPlain: `Surface g=9.8 m/s^2. Find g' at altitude h=${hRatio}R.`,
      unit: 'm/s²',
      expectedValue: gAtH,
      tolerancePct: 1.5,
      significantHint: 'Answer in m/s²',
      stepsLatex: [
        `g' = \\frac{g}{\\left(1 + \\frac{h}{R}\\right)^2} = \\frac{9.8}{(1 + ${hRatio})^2} = ${gAtH}\\text{ m/s}^2`,
      ],
    };
  },
];

const CHEM_FACTORIES: ProblemFactory[] = [
  // 1. Mole Concept: Molarity & Dilution / Mass
  (diff) => {
    if (diff === 1) {
      const m1 = pick([0.5, 1.0, 1.5, 2.0]);
      const v1 = pick([100, 150, 200, 250]);
      const v2 = pick([500, 750, 1000]);
      const m2 = roundSig((m1 * v1) / v2, 3);
      return {
        id: `calc_chem_mol_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject: 'Physical Chemistry',
        topic: 'Some Basic Concepts of Chemistry',
        difficulty: diff,
        promptLatex: `$${v1}\\text{ mL}$ of $${m1}\\text{ M}$ $\\text{H}_2\\text{SO}_4$ solution is diluted with water to a final volume of $${v2}\\text{ mL}$. Calculate the final molarity of the solution.`,
        promptPlain: `${v1} mL of ${m1} M H2SO4 diluted to ${v2} mL. Find final molarity.`,
        unit: 'M',
        expectedValue: m2,
        tolerancePct: 1.5,
        significantHint: 'Use M1V1 = M2V2',
        stepsLatex: [
          `M_1 V_1 = M_2 V_2 \\implies ${m1} \\times ${v1} = M_2 \\times ${v2}`,
          `M_2 = \\frac{${m1 * v1}}{${v2}} = ${m2}\\text{ M}`,
        ],
      };
    }
    // Mixing two solutions of NaOH
    const m1 = pick([0.2, 0.4, 0.5, 1.0]);
    const v1 = pick([100, 200, 250]);
    const m2 = pick([0.5, 0.8, 1.2, 1.5]);
    const v2 = pick([150, 300, 400]);
    const mMix = roundSig((m1 * v1 + m2 * v2) / (v1 + v2), 3);
    return {
      id: `calc_chem_mix_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physical Chemistry',
      topic: 'Some Basic Concepts of Chemistry',
      difficulty: diff,
      promptLatex: `$${v1}\\text{ mL}$ of $${m1}\\text{ M}$ $\\text{NaOH}$ is mixed with $${v2}\\text{ mL}$ of $${m2}\\text{ M}$ $\\text{NaOH}$ solution (assuming additive volumes). Calculate the resulting molarity.`,
      promptPlain: `${v1} mL of ${m1} M NaOH mixed with ${v2} mL of ${m2} M NaOH. Find resulting molarity.`,
      unit: 'M',
      expectedValue: mMix,
      tolerancePct: 1.5,
      significantHint: 'Answer in mol/L (M)',
      stepsLatex: [
        `M_{\\text{mix}} = \\frac{M_1 V_1 + M_2 V_2}{V_1 + V_2} = \\frac{${m1}\\times${v1} + ${m2}\\times${v2}}{${v1 + v2}} = ${mMix}\\text{ M}`,
      ],
    };
  },

  // 2. Atomic Structure: Bohr Orbit Energy / Radius
  (diff) => {
    const species = pick([
      { name: '\\text{He}^+', z: 2 },
      { name: '\\text{Li}^{2+}', z: 3 },
      { name: '\\text{H}', z: 1 },
    ]);
    const n1 = pick([1, 2]);
    const n2 = n1 + pick([1, 2]);
    if (diff === 1) {
      const energy = roundSig((-13.6 * species.z * species.z) / (n1 * n1), 2);
      return {
        id: `calc_chem_atom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject: 'Physical Chemistry',
        topic: 'Structure of Atom',
        difficulty: diff,
        promptLatex: `Calculate the total energy (in $\\text{eV}$) of an electron in the $n = ${n1}$ orbit of a $${species.name}$ ($Z = ${species.z}$) species.`,
        promptPlain: `Total energy in eV of electron in n=${n1} orbit of Z=${species.z}.`,
        unit: 'eV',
        expectedValue: energy,
        tolerancePct: 1.5,
        significantHint: 'Include negative sign for bound state',
        stepsLatex: [
          `E_n = -13.6 \\times \\frac{Z^2}{n^2}\\text{ eV} = -13.6 \\times \\frac{${species.z}^2}{${n1}^2} = ${energy}\\text{ eV}`,
        ],
      };
    }
    const deltaE = roundSig(13.6 * species.z * species.z * (1 / (n1 * n1) - 1 / (n2 * n2)), 2);
    return {
      id: `calc_chem_trans_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physical Chemistry',
      topic: 'Structure of Atom',
      difficulty: diff,
      promptLatex: `An electron in a $${species.name}$ ($Z = ${species.z}$) ion transitions from $n_2 = ${n2}$ to $n_1 = ${n1}$. Calculate the energy of the emitted photon in $\\text{eV}$.`,
      promptPlain: `Transition from n=${n2} to n=${n1} in Z=${species.z}. Find emitted photon energy in eV.`,
      unit: 'eV',
      expectedValue: deltaE,
      tolerancePct: 1.5,
      significantHint: 'Answer in eV',
      stepsLatex: [
        `\\Delta E = 13.6 Z^2 \\left(\\frac{1}{n_1^2} - \\frac{1}{n_2^2}\\right) = 13.6 \\times ${species.z * species.z} \\left(\\frac{1}{${n1 * n1}} - \\frac{1}{${n2 * n2}}\\right) = ${deltaE}\\text{ eV}`,
      ],
    };
  },

  // 3. Thermodynamics: Isothermal Work & Gibbs Free Energy
  (diff) => {
    if (diff <= 2) {
      const n = pick([1, 2, 3]);
      const tempK = pick([300, 400, 500]);
      const ratio = pick([2, 4, 5, 10]);
      const R = 8.314;
      const workKj = roundSig((-2.303 * n * R * tempK * Math.log10(ratio)) / 1000, 2);
      return {
        id: `calc_chem_thermo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject: 'Physical Chemistry',
        topic: 'Thermodynamics & Thermochemistry',
        difficulty: diff,
        promptLatex: `$${n}\\text{ mol}$ of an ideal gas expands isothermally and reversibly at $${tempK}\\text{ K}$ to $${ratio}$ times its initial volume ($R = 8.314\\text{ J mol}^{-1}\\text{K}^{-1}$). Calculate the work done $w$ in $\\text{kJ}$ (IUPAC sign convention).`,
        promptPlain: `${n} mol ideal gas expands isothermally reversibly at ${tempK} K by factor ${ratio}. Find work w in kJ.`,
        unit: 'kJ',
        expectedValue: workKj,
        tolerancePct: 2,
        significantHint: 'IUPAC: expansion work is negative (-)',
        stepsLatex: [
          `w = -2.303 nRT \\log_{10}\\left(\\frac{V_2}{V_1}\\right)`,
          `w = -2.303 \\times ${n} \\times 8.314 \\times ${tempK} \\times \\log_{10}(${ratio}) = ${roundSig(workKj * 1000, 0)}\\text{ J} = ${workKj}\\text{ kJ}`,
        ],
      };
    }
    const dH = pick([-45, -60, -85, -120]); // kJ
    const dS = pick([-80, -100, -120, 50, 90]); // J/K
    const T = pick([300, 400, 500]);
    const dG = roundSig(dH - (T * dS) / 1000, 2);
    return {
      id: `calc_chem_gibbs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physical Chemistry',
      topic: 'Thermodynamics & Thermochemistry',
      difficulty: diff,
      promptLatex: `For a reaction at $${T}\\text{ K}$, $\\Delta H^\\circ = ${dH}\\text{ kJ/mol}$ and $\\Delta S^\\circ = ${dS}\\text{ J K}^{-1}\\text{mol}^{-1}$. Calculate $\\Delta G^\\circ$ in $\\text{kJ/mol}$.`,
      promptPlain: `At ${T} K, dH=${dH} kJ/mol, dS=${dS} J/K.mol. Find dG in kJ/mol.`,
      unit: 'kJ/mol',
      expectedValue: dG,
      tolerancePct: 1.5,
      significantHint: 'Convert dS to kJ/K.mol first',
      stepsLatex: [
        `\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ = ${dH} - ${T} \\times \\left(\\frac{${dS}}{1000}\\right) = ${dG}\\text{ kJ/mol}`,
      ],
    };
  },

  // 4. Chemical Equilibrium: Kp from Kc
  (diff) => {
    const kc = pick([0.5, 1.2, 2.0, 4.0, 10]);
    const dn = diff === 1 ? 1 : pick([-2, -1, 1, 2]);
    const T = pick([300, 400, 500, 600]);
    const R = 0.0821;
    const kp = roundSig(kc * Math.pow(R * T, dn), 3);
    const rxn =
      dn === 1
        ? '\\text{PCl}_5(g) \\rightleftharpoons \\text{PCl}_3(g) + \\text{Cl}_2(g)'
        : dn === -1
        ? '2\\text{SO}_2(g) + \\text{O}_2(g) \\rightleftharpoons 2\\text{SO}_3(g)'
        : dn === -2
        ? '\\text{N}_2(g) + 3\\text{H}_2(g) \\rightleftharpoons 2\\text{NH}_3(g)'
        : '2\\text{NH}_3(g) \\rightleftharpoons \\text{N}_2(g) + 3\\text{H}_2(g)';
    return {
      id: `calc_chem_eq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physical Chemistry',
      topic: 'Chemical Equilibrium',
      difficulty: diff,
      promptLatex: `For the equilibrium $${rxn}$ at $${T}\\text{ K}$, $K_c = ${kc}$ (in $\\text{mol/L}$ units). Calculate $K_p$ using $R = 0.0821\\text{ L}\\cdot\\text{atm K}^{-1}\\text{mol}^{-1}$.`,
      promptPlain: `For reaction with dn=${dn} at ${T} K, Kc=${kc}. Calculate Kp.`,
      unit: 'atm^Δn',
      expectedValue: kp,
      tolerancePct: 2,
      significantHint: 'Use Kp = Kc (RT)^Δng',
      stepsLatex: [
        `\\Delta n_g = ${dn},\\quad RT = 0.0821 \\times ${T} = ${roundSig(R * T, 3)}`,
        `K_p = K_c (RT)^{\\Delta n_g} = ${kc} \\times (${roundSig(R * T, 3)})^{${dn}} = ${kp}`,
      ],
    };
  },

  // 5. Ionic Equilibrium: Buffer pH / Weak Acid pH
  (diff) => {
    if (diff === 1) {
      const conc = pick([0.01, 0.02, 0.005, 0.05]);
      const pH = roundSig(-Math.log10(conc), 2);
      return {
        id: `calc_chem_ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject: 'Physical Chemistry',
        topic: 'Ionic Equilibrium',
        difficulty: diff,
        promptLatex: `Calculate the $\\text{pH}$ of an aqueous $${conc}\\text{ M}$ $\\text{HCl}$ solution at $25^\\circ\\text{C}$.`,
        promptPlain: `Find pH of ${conc} M HCl at 25 C.`,
        unit: 'pH',
        expectedValue: pH,
        tolerancePct: 1.5,
        significantHint: 'pH = -log10[H+]',
        stepsLatex: [
          `[\\text{H}^+] = ${conc}\\text{ M} \\implies \\text{pH} = -\\log_{10}(${conc}) = ${pH}`,
        ],
      };
    }
    if (diff === 2) {
      // Weak acid Ka
      const conc = pick([0.1, 0.01, 0.2]);
      const kaExp = pick([5, 6]);
      const kaCoeff = pick([1, 1.8, 2.5, 4]);
      const ka = kaCoeff * Math.pow(10, -kaExp);
      const hPlus = Math.sqrt(ka * conc);
      const pH = roundSig(-Math.log10(hPlus), 2);
      return {
        id: `calc_chem_wacid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject: 'Physical Chemistry',
        topic: 'Ionic Equilibrium',
        difficulty: diff,
        promptLatex: `A weak monobasic acid $\\text{HA}$ ($K_a = ${kaCoeff} \\times 10^{-${kaExp}}$) has molarity $C = ${conc}\\text{ M}$. Calculate the $\\text{pH}$ of the solution.`,
        promptPlain: `Weak acid HA (Ka=${kaCoeff}e-${kaExp}), C=${conc} M. Find pH.`,
        unit: 'pH',
        expectedValue: pH,
        tolerancePct: 2,
        significantHint: 'Assume alpha << 1 so [H+] = sqrt(Ka * C)',
        stepsLatex: [
          `[\\text{H}^+] = \\sqrt{K_a C} = \\sqrt{${kaCoeff} \\times 10^{-${kaExp}} \\times ${conc}} = ${roundSig(hPlus * 1e4, 3)}\\times 10^{-4}\\text{ M}`,
          `\\text{pH} = -\\log_{10}[\\text{H}^+] = ${pH}`,
        ],
      };
    }
    // Buffer Henderson-Hasselbalch
    const pKa = 4.76;
    const salt = pick([0.2, 0.4, 0.5, 0.1]);
    const acid = pick([0.1, 0.2, 0.25]);
    const pH = roundSig(pKa + Math.log10(salt / acid), 2);
    return {
      id: `calc_chem_buf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physical Chemistry',
      topic: 'Ionic Equilibrium',
      difficulty: diff,
      promptLatex: `An acidic buffer contains $${acid}\\text{ M}$ $\\text{CH}_3\\text{COOH}$ ($\\text{p}K_a = 4.76$) and $${salt}\\text{ M}$ $\\text{CH}_3\\text{COONa}$. Calculate the $\\text{pH}$ of the buffer.`,
      promptPlain: `Buffer with ${acid} M CH3COOH (pKa=4.76) and ${salt} M CH3COONa. Find pH.`,
      unit: 'pH',
      expectedValue: pH,
      tolerancePct: 1.5,
      significantHint: 'Use Henderson-Hasselbalch equation',
      stepsLatex: [
        `\\text{pH} = \\text{p}K_a + \\log_{10}\\left(\\frac{[\\text{Salt}]}{[\\text{Acid}]}\\right) = 4.76 + \\log_{10}\\left(\\frac{${salt}}{${acid}}\\right) = ${pH}`,
      ],
    };
  },

  // 6. Solutions: Boiling Point Elevation / Osmotic Pressure
  (diff) => {
    const kb = 0.52;
    const wSolute = pick([9, 18, 27, 36]);
    const mSolute = 180; // glucose
    const wSolventG = pick([250, 500, 1000]);
    const molality = (wSolute / mSolute) / (wSolventG / 1000);
    const dTb = roundSig(kb * molality, 3);
    if (diff <= 2) {
      return {
        id: `calc_chem_sol_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject: 'Physical Chemistry',
        topic: 'Solutions',
        difficulty: diff,
        promptLatex: `$${wSolute}\\text{ g}$ of glucose ($M = 180\\text{ g/mol}$) is dissolved in $${wSolventG}\\text{ g}$ of water ($K_b = 0.52\\text{ K kg mol}^{-1}$). Calculate the elevation in boiling point $\\Delta T_b$.`,
        promptPlain: `${wSolute}g glucose (M=180) in ${wSolventG}g water (Kb=0.52). Find dTb in K.`,
        unit: 'K',
        expectedValue: dTb,
        tolerancePct: 2,
        significantHint: 'Answer in Kelvin (K)',
        stepsLatex: [
          `m = \\frac{${wSolute}/180}{${wSolventG}/1000} = ${roundSig(molality, 3)}\\text{ mol/kg}`,
          `\\Delta T_b = K_b \\cdot m = 0.52 \\times ${roundSig(molality, 3)} = ${dTb}\\text{ K}`,
        ],
      };
    }
    const iVal = pick([2, 3]);
    const conc = pick([0.05, 0.1, 0.2]);
    const T = 300;
    const pi = roundSig(iVal * conc * 0.0821 * T, 2);
    return {
      id: `calc_chem_osm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physical Chemistry',
      topic: 'Solutions',
      difficulty: diff,
      promptLatex: `Calculate the osmotic pressure (in $\\text{atm}$) of a $${conc}\\text{ M}$ aqueous electrolyte solution with van 't Hoff factor $i = ${iVal}$ at $300\\text{ K}$ ($R = 0.0821\\text{ L}\\cdot\\text{atm K}^{-1}\\text{mol}^{-1}$).`,
      promptPlain: `Osmotic pressure of ${conc} M solution with i=${iVal} at 300 K.`,
      unit: 'atm',
      expectedValue: pi,
      tolerancePct: 1.5,
      significantHint: 'Answer in atm',
      stepsLatex: [
        `\\Pi = i C R T = ${iVal} \\times ${conc} \\times 0.0821 \\times 300 = ${pi}\\text{ atm}`,
      ],
    };
  },

  // 7. Electrochemistry: Nernst Equation / Faraday's Law
  (diff) => {
    if (diff === 1) {
      const current = pick([2, 4, 5, 9.65]);
      const timeMin = pick([10, 20, 30, 50]);
      const mCu = roundSig((63.5 * current * timeMin * 60) / (2 * 96500), 3);
      return {
        id: `calc_chem_far_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject: 'Physical Chemistry',
        topic: 'Electrochemistry',
        difficulty: diff,
        promptLatex: `A steady current of $${current}\\text{ A}$ is passed through aqueous $\\text{CuSO}_4$ for $${timeMin}\\text{ minutes}$ ($M_{\\text{Cu}} = 63.5\\text{ g/mol}$, $1\\text{ F} = 96500\\text{ C}$). Calculate the mass of $\\text{Cu}$ deposited at the cathode.`,
        promptPlain: `Current ${current} A through CuSO4 for ${timeMin} min. Mass of Cu deposited (g)?`,
        unit: 'g',
        expectedValue: mCu,
        tolerancePct: 2,
        significantHint: 'Convert minutes to seconds; n = 2 for Cu2+',
        stepsLatex: [
          `Q = I t = ${current} \\times (${timeMin} \\times 60) = ${roundSig(current * timeMin * 60, 1)}\\text{ C}`,
          `m = \\frac{M I t}{n F} = \\frac{63.5 \\times ${roundSig(current * timeMin * 60, 1)}}{2 \\times 96500} = ${mCu}\\text{ g}`,
        ],
      };
    }
    const e0 = 1.10;
    const znConc = pick([0.1, 0.01, 0.2]);
    const cuConc = pick([1.0, 0.1, 0.01]);
    const safeZn = znConc === cuConc ? 0.1 : znConc;
    const safeCu = znConc === cuConc ? 0.01 : cuConc;
    const eCell = roundSig(e0 - (0.059 / 2) * Math.log10(safeZn / safeCu), 3);
    return {
      id: `calc_chem_nernst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physical Chemistry',
      topic: 'Electrochemistry',
      difficulty: diff,
      promptLatex: `For the Daniell cell $\\text{Zn}|\\text{Zn}^{2+}(${safeZn}\\text{ M})\\parallel\\text{Cu}^{2+}(${safeCu}\\text{ M})|\\text{Cu}$ at $298\\text{ K}$ with $E^\\circ_{\\text{cell}} = 1.10\\text{ V}$, calculate $E_{\\text{cell}}$ (use $\\frac{2.303RT}{F} = 0.059\\text{ V}$).`,
      promptPlain: `Daniell cell with [Zn2+]=${safeZn} M, [Cu2+]=${safeCu} M, E0=1.10 V. Find E_cell.`,
      unit: 'V',
      expectedValue: eCell,
      tolerancePct: 1.5,
      significantHint: 'Answer in Volts (V)',
      stepsLatex: [
        `E_{\\text{cell}} = E^\\circ_{\\text{cell}} - \\frac{0.059}{2} \\log_{10}\\frac{[\\text{Zn}^{2+}]}{[\\text{Cu}^{2+}]}`,
        `E_{\\text{cell}} = 1.10 - 0.0295 \\log_{10}\\left(\\frac{${safeZn}}{${safeCu}}\\right) = ${eCell}\\text{ V}`,
      ],
    };
  },

  // 8. Chemical Kinetics: First-Order Half Life & Time
  (diff) => {
    const tHalf = pick([10, 15, 20, 30, 40]);
    if (diff === 1) {
      const k = roundSig(0.693 / tHalf, 4);
      return {
        id: `calc_chem_kin1_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject: 'Physical Chemistry',
        topic: 'Chemical Kinetics',
        difficulty: diff,
        promptLatex: `A first-order reaction has a half-life $t_{1/2} = ${tHalf}\\text{ min}$. Calculate its rate constant $k$ in $\\text{min}^{-1}$.`,
        promptPlain: `First-order reaction t1/2 = ${tHalf} min. Find rate constant k in min^-1.`,
        unit: 'min⁻¹',
        expectedValue: k,
        tolerancePct: 2,
        significantHint: 'Use k = 0.693 / t_(1/2)',
        stepsLatex: [
          `k = \\frac{0.693}{t_{1/2}} = \\frac{0.693}{${tHalf}} = ${k}\\text{ min}^{-1}`,
        ],
      };
    }
    const pctDone = pick([75, 87.5, 90, 93.75, 99]);
    const fracRem = (100 - pctDone) / 100;
    const tReq = roundSig((tHalf * Math.log10(1 / fracRem)) / Math.log10(2), 2);
    return {
      id: `calc_chem_kin2_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: 'Physical Chemistry',
      topic: 'Chemical Kinetics',
      difficulty: diff,
      promptLatex: `A first-order reaction has $t_{1/2} = ${tHalf}\\text{ min}$. Calculate the time required (in minutes) for $${pctDone}\\%$ completion of the reaction.`,
      promptPlain: `First-order reaction t1/2=${tHalf} min. Time for ${pctDone}% completion?`,
      unit: 'min',
      expectedValue: tReq,
      tolerancePct: 2,
      significantHint: 'Answer in minutes',
      stepsLatex: [
        `k = \\frac{0.693}{${tHalf}}\\text{ min}^{-1},\\quad \\frac{[A]_0}{[A]} = \\frac{100}{${100 - pctDone}}`,
        `t = t_{1/2} \\cdot \\frac{\\log_{10}([A]_0/[A])}{\\log_{10} 2} = ${tReq}\\text{ min}`,
      ],
    };
  },
];

function validateProblem(p: CalcProblem): boolean {
  if (!Number.isFinite(p.expectedValue) || Number.isNaN(p.expectedValue)) return false;
  if (p.unit === 'pH' && (p.expectedValue < -0.5 || p.expectedValue > 14.5)) return false;
  if (p.stepsLatex.length === 0) return false;
  return true;
}

export function generateValidatedCalculationSet(
  subject: CalcSubject,
  difficulty: CalcDifficulty,
  count: number
): CalcProblem[] {
  const pool = subject === 'Physics' ? PHYSICS_FACTORIES : CHEM_FACTORIES;
  const problems: CalcProblem[] = [];
  let guard = 0;

  while (problems.length < count && guard < count * 8) {
    const factory = pool[problems.length % pool.length];
    const candidate = factory(difficulty);
    if (validateProblem(candidate)) {
      problems.push(candidate);
    }
    guard++;
  }
  return problems;
}

export function checkNumericAnswer(
  userInputRaw: string,
  expectedValue: number,
  tolerancePct: number
): { parsed: number | null; isCorrect: boolean } {
  const cleaned = userInputRaw.trim().replace(/,/g, '');
  if (!cleaned) return { parsed: null, isCorrect: false };
  const num = Number(cleaned);
  if (!Number.isFinite(num) || Number.isNaN(num)) return { parsed: null, isCorrect: false };

  const absTol = Math.max(Math.abs(expectedValue) * (tolerancePct / 100), 0.015);
  return {
    parsed: num,
    isCorrect: Math.abs(num - expectedValue) <= absTol,
  };
}
