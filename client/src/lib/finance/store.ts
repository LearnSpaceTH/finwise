import { nanoid } from "nanoid";
import { createContext, useContext } from "react";
import { readCookieValue, readCookieValueAsync, writeCookieValue, writeCookieValueAsync } from "./cookieStorage";
import { toISODate } from "./period";
import type { AppState, Category, Transaction, TxType } from "./types";

export const STORAGE_KEY = "finwise-state-v1";

export interface FinanceContextValue {
  state: AppState;
  addTransaction: (t: Omit<Transaction, "id" | "createdAt">) => void;
  updateTransaction: (id: string, t: Omit<Transaction, "id" | "createdAt">) => void;
  deleteTransaction: (id: string) => void;
  addCategory: (c: Omit<Category, "id">) => void;
  updateCategory: (id: string, c: Omit<Category, "id">) => void;
  deleteCategory: (id: string, moveToId: string) => void;
  setDebt: (balance: number, annualRate: number) => void;
  loadSample: () => void;
  clearAll: () => void;
  importState: (json: string) => void;
}

export const FinanceContext = createContext<FinanceContextValue | null>(null);

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside FinanceProvider");
  return ctx;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "inc-salary", name: "เงินเดือน", type: "income", color: "#0e9f6e" },
  { id: "inc-freelance", name: "งานพิเศษ / ฟรีแลนซ์", type: "income", color: "#22c55e" },
  { id: "inc-bonus", name: "โบนัส / รางวัล", type: "income", color: "#84cc16" },
  { id: "inc-invest", name: "ผลตอบแทนการลงทุน", type: "income", color: "#10b981" },
  { id: "inc-other", name: "รายรับอื่น ๆ", type: "income", color: "#4ade80" },
  { id: "exp-home", name: "ค่าเช่า / ค่าบ้าน", type: "expense", color: "#e11d48", essential: true },
  { id: "exp-food", name: "อาหารและเครื่องดื่ม", type: "expense", color: "#f97316", essential: true },
  { id: "exp-transport", name: "เดินทาง / น้ำมัน", type: "expense", color: "#f59e0b", essential: true },
  { id: "exp-utility", name: "ค่าน้ำ ค่าไฟ ค่าเน็ต", type: "expense", color: "#06b6d4", essential: true },
  { id: "exp-phone", name: "ค่าโทรศัพท์", type: "expense", color: "#0ea5e9", essential: true },
  { id: "exp-health", name: "สุขภาพ / ประกัน", type: "expense", color: "#8b5cf6", essential: true },
  { id: "exp-family", name: "ค่าใช้จ่ายในครอบครัว", type: "expense", color: "#ec4899" },
  { id: "exp-shopping", name: "ช้อปปิ้ง", type: "expense", color: "#d946ef" },
  { id: "exp-fun", name: "บันเทิง / ทานข้าวนอกบ้าน", type: "expense", color: "#a855f7" },
  { id: "exp-debt", name: "ผ่อนชำระหนี้", type: "expense", color: "#64748b", essential: true },
  { id: "exp-other", name: "รายจ่ายอื่น ๆ", type: "expense", color: "#94a3b8" },
];

export function emptyState(): AppState {
  return {
    version: 1,
    categories: DEFAULT_CATEGORIES.map(c => ({ ...c })),
    transactions: [],
    debt: { balance: 0, annualRate: 0.18 },
  };
}

/** สุ่มแบบกำหนดค่าได้ เพื่อให้ข้อมูลตัวอย่างคงที่ */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/** สร้างรายการตัวอย่างย้อนหลัง 5 เดือน */
export function sampleState(today = new Date()): AppState {
  const rand = seeded(42);
  const txs: Transaction[] = [];
  const push = (type: TxType, categoryId: string, amount: number, date: Date, note?: string) => {
    txs.push({
      id: nanoid(10),
      type,
      categoryId,
      amount: Math.round(amount),
      date: toISODate(date),
      note,
      createdAt: date.getTime(),
    });
  };

  for (let m = 4; m >= 0; m--) {
    const base = new Date(today.getFullYear(), today.getMonth() - m, 1);
    const daysInMonth = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const isCurrent = m === 0;
    const dayLimit = isCurrent ? Math.min(today.getDate(), daysInMonth) : daysInMonth;
    const at = (day: number) => new Date(base.getFullYear(), base.getMonth(), Math.min(day, dayLimit));
    const jitter = () => 0.85 + rand() * 0.3;

    // รายรับ
    push("income", "inc-salary", 28500, at(25), "เงินเดือน");
    if (rand() > 0.5) push("income", "inc-freelance", 4500 * jitter(), at(12), "งานออกแบบ");
    if (m === 3) push("income", "inc-bonus", 12000, at(20), "โบนัสครึ่งปี");
    push("income", "inc-invest", 180 * jitter(), at(5), "ดอกเบี้ย / ปันผล");

    // รายจ่ายจำเป็น
    push("expense", "exp-home", 8500, at(1), "ค่าเช่าคอนโด");
    push("expense", "exp-debt", 3200, at(3), "ผ่อนบัตรเครดิต");
    push("expense", "exp-utility", 1450 * jitter(), at(8), "ค่าไฟ ค่าน้ำ");
    push("expense", "exp-phone", 599, at(10), "แพ็กเกจรายเดือน");
    push("expense", "exp-health", 650, at(15), "ประกันสุขภาพ");
    for (let d = 1; d <= dayLimit; d += 1) {
      if (rand() > 0.45) push("expense", "exp-food", 60 + rand() * 180, at(d), rand() > 0.6 ? "ข้าวกลางวัน" : "กาแฟ");
    }
    for (let d = 2; d <= dayLimit; d += 4) push("expense", "exp-transport", 40 + rand() * 120, at(d), "ค่าเดินทาง");

    // รายจ่าย discretionary
    push("expense", "exp-family", 2500 * jitter(), at(6), "โอนให้ที่บ้าน");
    push("expense", "exp-fun", 1200 * jitter(), at(14), "ไปกินข้าวกับเพื่อน");
    if (rand() > 0.35) push("expense", "exp-shopping", 800 + rand() * 2200, at(18), "เสื้อผ้า / ของใช้");
  }

  return {
    version: 1,
    categories: DEFAULT_CATEGORIES.map(c => ({ ...c })),
    transactions: txs.sort((a, b) => (a.date < b.date ? 1 : -1)),
    debt: { balance: 48000, annualRate: 0.18 },
  };
}

export function loadState(): AppState {
  try {
    const cookieRaw = readCookieValue(STORAGE_KEY);
    if (cookieRaw) return normalize(JSON.parse(cookieRaw));

    // ย้ายข้อมูลจากเวอร์ชันเดิมให้อัตโนมัติครั้งเดียว แล้วลบสำเนา localStorage
    const legacyRaw = typeof localStorage === "undefined" ? null : localStorage.getItem(STORAGE_KEY);
    if (legacyRaw) {
      return normalize(JSON.parse(legacyRaw));
    }

    return sampleState();
  } catch {
    return emptyState();
  }
}

/** อ่าน state ที่บีบอัดด้วย gzip หลัง browser APIs พร้อมใช้งาน */
export async function loadStateAsync(): Promise<AppState> {
  try {
    const cookieRaw = await readCookieValueAsync(STORAGE_KEY);
    if (cookieRaw) return normalize(JSON.parse(cookieRaw));

    const legacyRaw = typeof localStorage === "undefined" ? null : localStorage.getItem(STORAGE_KEY);
    if (legacyRaw) {
      const migrated = normalize(JSON.parse(legacyRaw));
      if (await writeCookieValueAsync(STORAGE_KEY, JSON.stringify(migrated))) localStorage.removeItem(STORAGE_KEY);
      return migrated;
    }

    const s = sampleState();
    await writeCookieValueAsync(STORAGE_KEY, JSON.stringify(s));
    return s;
  } catch {
    return sampleState();
  }
}

export function normalize(data: Partial<AppState> | null | undefined): AppState {
  const base = emptyState();
  if (!data || typeof data !== "object") return base;
  const categories = Array.isArray(data.categories) && data.categories.length ? data.categories : base.categories;
  const transactions = Array.isArray(data.transactions)
    ? data.transactions
        .filter(t => t && typeof t.amount === "number" && typeof t.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.date))
        .map(t => ({ ...t, id: t.id ?? nanoid(10), createdAt: t.createdAt ?? Date.now() }))
    : [];
  return {
    version: 1,
    categories,
    transactions,
    debt: data.debt && typeof data.debt.balance === "number" ? data.debt : base.debt,
  };
}

export function saveState(s: AppState) {
  writeCookieValue(STORAGE_KEY, JSON.stringify(s));
}

export async function saveStateAsync(s: AppState) {
  await writeCookieValueAsync(STORAGE_KEY, JSON.stringify(s));
}
