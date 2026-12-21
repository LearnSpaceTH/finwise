import type { DebtProfile, RiskLevel } from "./types";

export type OptionId = "savings" | "fixed" | "govbond" | "mutual" | "stocks" | "gold" | "payDebt";

export interface OptionDef {
  id: OptionId;
  name: string;
  shortName: string;
  /** ผลตอบแทนต่อปีโดยประมาณ (ก่อนหักเงินเฟ้อ) */
  annualReturn: number;
  /** ความผันผวนต่อปีโดยประมาณ (ส่วนเบี่ยงเบนมาตรฐาน) */
  volatility: number;
  /** ความคล่องตัว 0..1 (ถอนได้ง่ายแค่ไหน) */
  liquidity: number;
  /** ระยะเวลาขั้นต่ำที่ควรถือ (ปี) */
  minHorizon: number;
  tagline: string;
  description: string;
  pros: string[];
  cons: string[];
  cautions: string[];
  suitableFor: string;
  mainRisks: string[];
  color: string;
}

export const INFLATION = 0.03;

export const OPTIONS: OptionDef[] = [
  {
    id: "savings",
    name: "เงินฝากออมทรัพย์ / บัญชีดิจิทัล",
    shortName: "ออมทรัพย์",
    annualReturn: 0.015,
    volatility: 0.002,
    liquidity: 1,
    minHorizon: 0,
    tagline: "ปลอดภัย ถอนได้ทุกวัน",
    description:
      "ฝากเงินไว้กับธนาคาร ได้ดอกเบี้ยต่ำแต่แทบไม่มีความเสี่ยงเรื่องเงินต้น เงินฝากได้รับการคุ้มครองจากกองทุนคุ้มครองเงินฝาก (DPA) รายบุคคล",
    pros: ["ถอนใช้ได้ทันที", "เงินต้นปลอดภัยแทบ 100%", "ไม่มีค่าธรรมเนียมซับซ้อน"],
    cons: ["ผลตอบแทนต่ำกว่าระยะยาวเงินเฟ้อ", "ดอกเบี้ยโดนหักภาษี ณ ที่จ่าย 15%"],
    cautions: [
      "ดอกเบี้ยที่ได้รับจริงมักต่ำกว่าเงินเฟ้อ เงินจึงมีอำนาจซื้อลดลง",
      "เหมาะเป็นที่พักเงินสำรองฉุกเฉิน ไม่ใช่เงินลงทุนระยะยาว",
    ],
    suitableFor: "คนที่ต้องการเงินสำรองฉุกเฉินหรืออาจต้องใช้เงินใน 1–3 เดือน",
    mainRisks: ["ความเสี่ยงเงินเฟ้อ (อำนาจซื้อลดลง)", "ความเสี่ยงดอกเบี้ยลดลง"],
    color: "#0e9f6e",
  },
  {
    id: "fixed",
    name: "เงินฝากประจำ 12 เดือน",
    shortName: "ฝากประจำ",
    annualReturn: 0.021,
    volatility: 0.002,
    liquidity: 0.4,
    minHorizon: 1,
    tagline: "ดอกเบี้ยสูงกว่าออมทรัพย์เล็กน้อย",
    description:
      "ล็อกเงินไว้กับธนาคารเป็นเวลาที่กำหนด เช่น 12 หรือ 24 เดือน แลกกับดอกเบี้ยที่สูงกว่าเงินฝากออมทรัพย์",
    pros: ["ดอกเบี้ยแน่นอนตามสัญญา", "เงินต้นปลอดภัย", "มีวินัยการออมมากขึ้น"],
    cons: ["ถอนก่อนกำหนดได้ดอกเบี้ยอัตราออมทรัพย์", "ดอกเบี้ยยังต่ำกว่าเงินเฟ้อเล็กน้อย"],
    cautions: [
      "ควรใช้เฉพาะเงินที่ไม่ต้องใช้ภายในระยะเวลาไม่ต่ำกว่า 1 ปี",
      "อ่านเงื่อนไขการถอนก่อนกำหนดและค่าธรรมเนียมธนาคาร",
    ],
    suitableFor: "คนที่มีเงินก้อนที่รู้ว่าจะไม่ใช้ภายใน 6–12 เดือน",
    mainRisks: ["สภาพคล่องต่ำ", "ความเสี่ยงเงินเฟ้อ", "ความเสี่ยงดอกเบี้ยในอนาคต"],
    color: "#14b8a6",
  },
  {
    id: "payDebt",
    name: "ใช้เงินส่วนเกินชำระหนี้ก่อน",
    shortName: "ชำระหนี้",
    annualReturn: 0, // ใช้ดอกเบี้ยของหนี้จริง
    volatility: 0,
    liquidity: 0,
    minHorizon: 0,
    tagline: "ผลตอบแทนเท่ากับดอกเบี้ยที่ไม่ต้องจ่าย",
    description:
      "นำเงินส่วนเกินไปโปะหนี้ที่คิดดอกเบี้ยสูง เช่น บัตรเครดิตหรือสินเชื่อส่วนบุคคล ผลตอบแทนที่ได้เท่ากับอัตราดอกเบี้ยของหนี้นั้นแบบแน่นอน 100%",
    pros: ["ผลตอบแทนแน่นอนและสูงมากเมื่อดอกเบี้ยสูง", "ลดความเครียดทางการเงิน", "ไม่ต้องเสียภาษี"],
    cons: ["เงินไปต่อในสภาพคล่อง ใช้ยามฉุกเฉินไม่ได้", "ไม่ได้เพิ่มพอร์ตลงทุน"],
    cautions: [
      "ชำระหนี้ที่ดอกเบี้ยสูงที่สุดก่อน (คิดดอกเบี้ยแบบลดต้นลดดอกเท่านั้น)",
      "อย่าใช้เงินสำรองฉุกเฉินไปชำระหนี้จนหมด",
      "ถ้าหนี้ไม่มีดอกเบี้ยหรือดอกเบี้ยต่ำมาก การลงทุนอาจคุ้มกว่า",
    ],
    suitableFor: "คนที่มีหนี้ดอกเบี้ยสูงกว่า 7% ต่อปี",
    mainRisks: ["ความเสี่ยงสภาพคล่อง", "ชำระหนี้ผิดลำดับทำให้เสียโอกาส"],
    color: "#e11d48",
  },
  {
    id: "govbond",
    name: "พันธบัตรรัฐบาล / กองทุนตราสารหนี้",
    shortName: "ตราสารหนี้",
    annualReturn: 0.028,
    volatility: 0.03,
    liquidity: 0.6,
    minHorizon: 2,
    tagline: "ผลตอบแทนสม่ำเสมอ เสี่ยงต่ำ",
    description:
      "ลงทุนผ่านพันธบัตรออมทรัพย์ของรัฐหรือกองทุนรวมตราสารหนี้ ได้ผลตอบแทนสูงกว่าเงินฝากเล็กน้อย โดยมีความผันผวนต่ำ",
    pros: ["ผันผวนน้อย", "ได้ผลตอบแทนสม่ำเสมอ", "เข้าถึงง่ายผ่านแอปธนาคาร"],
    cons: ["ผลตอบแทนยังต่ำกว่าหุ้น", "มูลค่าหน่วยลงทุนอาจแกว่งเมื่อดอกเบี้ยขยับ"],
    cautions: [
      "พิจารณาค่าธรรมเนียมกองทุน (TER) เพราะกินผลตอบแทนโดยตรง",
      "ควรลงทุนระยะ 2 ปีขึ้นไปเพื่อลดความเสี่ยงจากราคา",
    ],
    suitableFor: "คนที่ต้องการผลตอบแทนมากกว่าเงินฝากแต่รับความเสี่ยงได้น้อย",
    mainRisks: ["ความเสี่ยงดอกเบี้ย", "ความเสี่ยงเครดิตผู้ออก (ต่ำ)", "ความเสี่ยงเงินเฟ้อ"],
    color: "#0ea5e9",
  },
  {
    id: "gold",
    name: "ทองคำ",
    shortName: "ทองคำ",
    annualReturn: 0.05,
    volatility: 0.18,
    liquidity: 0.8,
    minHorizon: 3,
    tagline: "สินทรัพย์ป้องกันความเสี่ยงวิกฤต",
    description:
      "ทองคำเป็นสินทรัพย์ที่มักปรับตัวขึ้นในช่วงวิกฤต แต่ราคาผันผวนค่อนข้างสูงและไม่ก่อให้เกิดกระแสเงินสด",
    pros: ["ช่วยกระจายความเสี่ยงพอร์ต", "ป้องกันเงินเฟ้อได้ดี", "ซื้อขายได้คล่อง"],
    cons: ["ราคาขึ้นลงแรง", "ไม่มีปันผลหรือดอกเบี้ย", "มีค่าสเปรดซื้อขาย"],
    cautions: [
      "ควรถือเป็นส่วนเสริม (ไม่เกิน 10–20% ของพอร์ต) ไม่ใช่เงินหลัก",
      "ไม่ควรใช้เงินกู้หรือเงินออมฉุกเฉินลงทุนทองคำ",
    ],
    suitableFor: "คนที่ต้องการกระจายความเสี่ยงระยะยาว",
    mainRisks: ["ความผันผวนราคาสูง", "ค่าเงิน", "ความเสี่ยงสภาพคล่องในยามวิกฤต"],
    color: "#d4a017",
  },
  {
    id: "mutual",
    name: "กองทุนรวม (ผสม / หุ้น)",
    shortName: "กองทุนรวม",
    annualReturn: 0.06,
    volatility: 0.15,
    liquidity: 0.75,
    minHorizon: 5,
    tagline: "กระจายความเสี่ยงผ่านผู้จัดการกองทุน",
    description:
      "นำเงินไปลงทุนผ่านกองทุนรวมที่บริหารโดยบริษัทจัดการกองทุน ซึ่งกระจายเงินลงทุนในหลายหลักทรัพย์ เหมาะกับมือใหม่",
    pros: ["กระจายความเสี่ยงอัตโนมัติ", "เริ่มต้นด้วยเงินน้อยได้", "มีข้อมูลและผู้จัดการมืออาชีพ"],
    cons: ["มีค่าธรรมเนียมการจัดการ", "มูลค่าพอร์ตอาจขาดทุนได้ในระยะสั้น"],
    cautions: [
      "เลือกกองทุนที่ค่าธรรมเนียมต่ำ และอ่าน Factsheet ก่อนลงทุน",
      "ควรลงทุนแบบ DCA อย่างสม่ำเสมอ อย่างน้อย 5 ปี",
    ],
    suitableFor: "คนที่ต้องการลงทุนระยะกลางถึงยาวและไม่อยากเลือกหุ้นเอง",
    mainRisks: ["ความเสี่ยงตลาด", "ความเสี่ยงผู้จัดการกองทุน", "ความเสี่ยงสภาพคล่อง"],
    color: "#6366f1",
  },
  {
    id: "stocks",
    name: "หุ้นรายตัว / ETF",
    shortName: "หุ้น",
    annualReturn: 0.08,
    volatility: 0.2,
    liquidity: 0.9,
    minHorizon: 7,
    tagline: "ผลตอบแทนสูงสุด แต่ผันผวนสูงสุด",
    description:
      "ซื้อหุ้นของบริษัทโดยตรงหรือผ่านกองทุนดัชนี (ETF) ในอดีตหุ้นให้ผลตอบแทนสูงที่สุดในระยะยาว แต่ราคาขึ้นลงแรง",
    pros: ["ผลตอบแทนคาดการณ์ระยะยาวสูงที่สุด", "ซื้อขายได้ทุกวันทำการ", "อาจได้รับเงินปันผล"],
    cons: ["ขาดทุนได้มากกว่า 30–50% ในช่วงวิกฤต", "ต้องใช้ความรู้และเวลาติดตาม"],
    cautions: [
      "ไม่ควรลงทุนหุ้นด้วยเงินที่ต้องใช้อีก 5 ปี",
      "กระจายหลายตัวหรือใช้ ETF แทนหุ้นรายตัว",
      "ตั้งจิตใจรับความผันผวนที่อาจเกิน -40% ได้",
    ],
    suitableFor: "คนที่มีเงินสำรองครบและรับความผันผวนได้สูง",
    mainRisks: ["ความผันผวนราคาสูง", "ความเสี่ยงเฉพาะกิจการ", "ความเสี่ยงตลาด", "ความเสี่ยงสภาพคล่องในยามวิกฤต"],
    color: "#f97316",
  },
];

export function getOption(id: OptionId): OptionDef {
  return OPTIONS.find(o => o.id === id)!;
}

export function riskLevel(volatility: number): RiskLevel {
  if (volatility < 0.05) return "ต่ำ";
  if (volatility < 0.12) return "ปานกลาง";
  return "สูง";
}

export type Profile = "conservative" | "balanced" | "aggressive";

export const PROFILES: Record<Profile, { label: string; weights: { ret: number; risk: number; liq: number }; maxVol: number }> = {
  conservative: { label: "ระมัดระวัง", weights: { ret: 0.25, risk: 0.5, liq: 0.25 }, maxVol: 0.06 },
  balanced: { label: "สมดุล", weights: { ret: 0.45, risk: 0.35, liq: 0.2 }, maxVol: 0.18 },
  aggressive: { label: "กล้าเสี่ยง", weights: { ret: 0.6, risk: 0.25, liq: 0.15 }, maxVol: 0.35 },
};

export interface OptionInputs {
  monthly: number;
  years: number;
  profile: Profile;
  debt: DebtProfile;
  /** เงินสำรองเผื่อฉุกเฉินกี่เดือน */
  emergencyMonths: number;
}

export interface OptionResult {
  option: OptionDef;
  annualReturn: number; // ใช้จริง (หนี้ใช้ดอกเบี้ยหนี้)
  risk: RiskLevel;
  projected: number; // มูลค่าในอนาคต (ตัวกลาง)
  contributed: number;
  gain: number; // projected - contributed
  realProjected: number; // หักเงินเฟ้อ
  downside: number; // มูลค่ากรณีแย่ (ผลตอบแทน = r - σ)
  upside: number; // มูลค่ากรณีดี
  scores: { ret: number; risk: number; liq: number; total: number };
  notes: string[];
}

/** มูลค่าในอนาคตของเงินออมรายเดือนแบบทบต้นรายเดือน */
export function futureValue(monthly: number, annualRate: number, years: number): number {
  const n = Math.round(years * 12);
  if (n <= 0) return 0;
  const i = Math.pow(1 + annualRate, 1 / 12) - 1;
  if (Math.abs(i) < 1e-9) return monthly * n;
  return monthly * ((Math.pow(1 + i, n) - 1) / i);
}

function clamp(x: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, x));
}

export function evaluateOptions(inputs: OptionInputs): OptionResult[] {
  const { monthly, years, profile, debt, emergencyMonths } = inputs;
  const p = PROFILES[profile];
  const contributed = monthly * Math.round(years * 12);
  const results: OptionResult[] = [];

  for (const option of OPTIONS) {
    const isDebt = option.id === "payDebt";
    if (isDebt && debt.balance <= 0) continue;
    const rate = isDebt ? debt.annualRate : option.annualReturn;
    const vol = isDebt ? 0 : option.volatility;

    const projected = futureValue(monthly, rate, years);
    const realProjected = projected / Math.pow(1 + INFLATION, years);
    const gain = projected - contributed;
    const downside = futureValue(monthly, clamp(rate - vol, -0.5, 1), years);
    const upside = futureValue(monthly, clamp(rate + vol, -0.5, 1), years);
    const realCagr = Math.pow(realProjected / Math.max(contributed, 1), 1 / years) - 1;

    // คะแนนผลตอบแทน: CAGR ที่แท้จริง -3%..+7% → 0..100
    const ret = clamp(((realCagr + 0.03) / 0.1) * 100, 0, 100);
    // คะแนนความเสี่ยง: ผันผวน 0..25% → 100..0
    const riskScore = clamp(100 - vol * 400, 0, 100);
    const liq = option.liquidity * 100;

    let total = ret * p.weights.ret + riskScore * p.weights.risk + liq * p.weights.liq;

    const notes: string[] = [];
    if (vol > p.maxVol) {
      const over = (vol - p.maxVol) * 100;
      total -= over * 1.5;
      notes.push(`ความผันผวนสูงเกินเกณฑ์ "${p.label}" (สูงกว่า ${Math.round(p.maxVol * 100)}%)`);
    }
    if (emergencyMonths < 3 && option.liquidity >= 0.9) {
      total += 8;
      notes.push("เงินสำรองฉุกเฉินยังไม่ถึง 3 เดือน ทางเลือกนี้ถอนได้คล่องจึงได้คะแนนพิเศษ");
    }
    if (option.minHorizon > years) {
      total -= 15;
      notes.push(`แนะนำถืออย่างน้อย ${option.minHorizon} ปี แต่ตั้งระยะเวลาไว้ ${years} ปี`);
    }
    if (isDebt) {
      notes.push(`อัตราดอกเบี้ยหนี้ ${(rate * 100).toFixed(1)}%/ปี — ผลตอบแทนเท่ากับดอกเบี้ยที่ไม่ต้องจ่าย`);
    }

    results.push({
      option,
      annualReturn: rate,
      risk: isDebt ? "ต่ำ" : riskLevel(vol),
      projected,
      contributed,
      gain,
      realProjected,
      downside,
      upside,
      scores: { ret, risk: riskScore, liq, total: clamp(total, 0, 100) },
      notes,
    });
  }

  results.sort((a, b) => b.scores.total - a.scores.total);
  return results;
}

export function recommendedMix(results: OptionResult[], profile: Profile): { id: OptionId; share: number }[] {
  const byId = new Map(results.map(r => [r.option.id, r]));
  const has = (id: OptionId) => byId.has(id);
  let mix: { id: OptionId; share: number }[];
  if (profile === "conservative") {
    mix = [
      { id: "savings", share: 0.5 },
      { id: "fixed", share: 0.3 },
      { id: "govbond", share: 0.2 },
    ];
  } else if (profile === "balanced") {
    mix = [
      { id: "savings", share: 0.25 },
      { id: "govbond", share: 0.25 },
      { id: "mutual", share: 0.35 },
      { id: "gold", share: 0.15 },
    ];
  } else {
    mix = [
      { id: "savings", share: 0.15 },
      { id: "mutual", share: 0.35 },
      { id: "stocks", share: 0.4 },
      { id: "gold", share: 0.1 },
    ];
  }
  if (has("payDebt")) mix = [{ id: "payDebt", share: 1 }];
  return mix.filter(m => has(m.id));
}
