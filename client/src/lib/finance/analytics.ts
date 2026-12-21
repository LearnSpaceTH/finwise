import { inRange, monthLabel, periodRange, previousRange, type DateRange } from "./period";
import type { Category, Transaction } from "./types";

export function formatTHB(value: number, opts: { compact?: boolean; sign?: boolean } = {}): string {
  const abs = Math.abs(value);
  let body: string;
  if (opts.compact && abs >= 1_000_000) body = `${trimZero((abs / 1_000_000).toFixed(2))} ล้าน`;
  else if (opts.compact && abs >= 10_000) body = `${(abs / 1000).toFixed(1)} พัน`;
  else body = abs.toLocaleString("en-US", { maximumFractionDigits: abs < 100 ? 2 : 0 });
  const sign = value < 0 ? "−" : opts.sign && value > 0 ? "+" : "";
  return `${sign}฿${body}`;
}

function trimZero(s: string): string {
  return s.replace(/\.?0+$/, "");
}

export interface Totals {
  income: number;
  expense: number;
  balance: number;
  savingsRate: number; // 0..1 (อาจติดลบ)
  txCount: number;
}

export function totals(txs: Transaction[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (t.type === "income") income += t.amount;
    else expense += t.amount;
  }
  const balance = income - expense;
  const savingsRate = income > 0 ? balance / income : 0;
  return { income, expense, balance, savingsRate, txCount: txs.length };
}

export function txInRange(txs: Transaction[], r: DateRange): Transaction[] {
  return txs.filter(t => inRange(t.date, r));
}

export interface CategorySlice {
  categoryId: string;
  name: string;
  color: string;
  total: number;
  count: number;
  share: number;
  previous: number;
  change: number; // สัดส่วนเปลี่ยนแปลง เทียบช่วงก่อน (-1..)
}

export function byCategory(
  txs: Transaction[],
  categories: Category[],
  type: "income" | "expense",
  range: DateRange,
): CategorySlice[] {
  const prev = previousRange(range);
  const map = new Map<string, CategorySlice>();
  let total = 0;
  let prevTotal = 0;

  for (const t of txs) {
    if (t.type !== type) continue;
    if (inRange(t.date, range)) {
      const c = categories.find(x => x.id === t.categoryId);
      const slice = map.get(t.categoryId) ?? {
        categoryId: t.categoryId,
        name: c?.name ?? "ไม่ระบุ",
        color: c?.color ?? "#94a3b8",
        total: 0,
        count: 0,
        share: 0,
        previous: 0,
        change: 0,
      };
      slice.total += t.amount;
      slice.count += 1;
      map.set(t.categoryId, slice);
      total += t.amount;
    }
  }
  for (const t of txs) {
    if (t.type !== type) continue;
    if (inRange(t.date, prev)) {
      const slice = map.get(t.categoryId);
      if (slice) slice.previous += t.amount;
      prevTotal += t.amount;
    }
  }
  const list = Array.from(map.values());
  for (const s of list) {
    s.share = total > 0 ? s.total / total : 0;
    s.change = s.previous > 0 ? (s.total - s.previous) / s.previous : s.total > 0 ? 1 : 0;
  }
  list.sort((a, b) => b.total - a.total);
  return list;
}

export interface MonthlyPoint {
  key: string;
  label: string;
  income: number;
  expense: number;
  balance: number;
}

/** แนวโน้มรายเดือนย้อนหลัง n เดือน ตาม anchor (YYYY-MM-DD) */
export function monthlyTrend(txs: Transaction[], anchor: string, n = 6): MonthlyPoint[] {
  const [y0, m0] = anchor.split("-").map(Number);
  const points: MonthlyPoint[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(y0, m0 - 1 - i, 15);
    const r = periodRange("month", `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-15`);
    const t = totals(txInRange(txs, r));
    points.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: monthLabel(d.getFullYear(), d.getMonth()),
      income: t.income,
      expense: t.expense,
      balance: t.balance,
    });
  }
  return points;
}

export interface DailyPoint {
  date: string;
  day: number;
  income: number;
  expense: number;
}

/** รายรับรายจ่ายรายวันภายในเดือนของ anchor */
export function dailyInMonth(txs: Transaction[], anchor: string): DailyPoint[] {
  const r = periodRange("month", anchor);
  const [y, m] = anchor.split("-").map(Number);
  const days = new Date(y, m, 0).getDate();
  const out: DailyPoint[] = [];
  for (let d = 1; d <= days; d++) {
    const date = `${r.start.slice(0, 8)}${String(d).padStart(2, "0")}`;
    out.push({ date, day: d, income: 0, expense: 0 });
  }
  const idx = new Map(out.map(p => [p.date, p]));
  for (const t of txs) {
    const p = idx.get(t.date);
    if (!p) continue;
    if (t.type === "income") p.income += t.amount;
    else p.expense += t.amount;
  }
  return out;
}

/** ค่าเฉลี่ยรายเดือนจาก n เดือนล่าสุด (รวมเดือนปัจจุบัน) — ใช้เป็นฐานคำนวณทางเลือกการลงทุน */
export function monthlyAverages(
  txs: Transaction[],
  categories: Category[],
  anchor: string,
  n = 3,
): { income: number; expense: number; essentialExpense: number } {
  const essentialIds = new Set(categories.filter(c => c.essential).map(c => c.id));
  const [y0, m0] = anchor.split("-").map(Number);
  let income = 0;
  let expense = 0;
  let essential = 0;
  for (let i = 0; i < n; i++) {
    const d = new Date(y0, m0 - 1 - i, 15);
    const r = periodRange("month", `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-15`);
    const t = totals(txInRange(txs, r));
    income += t.income;
    expense += t.expense;
    essential += txs
      .filter(x => x.type === "expense" && essentialIds.has(x.categoryId) && inRange(x.date, r))
      .reduce((acc, x) => acc + x.amount, 0);
  }
  return { income: income / n, expense: expense / n, essentialExpense: essential / n };
}
