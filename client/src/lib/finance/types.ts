export type TxType = "income" | "expense";

export interface Category {
  id: string;
  name: string;
  type: TxType;
  color: string;
  /** หมวดหมู่นี้เป็นรายจ่ายที่จำเป็น (ค่าบ้าน ค่ากิน) หรือไม่ ใช้ประเมินเงินสำรอง */
  essential?: boolean;
}

export interface Transaction {
  id: string;
  type: TxType;
  categoryId: string;
  amount: number;
  /** วันที่ในรูปแบบ YYYY-MM-DD */
  date: string;
  note?: string;
  createdAt: number;
}

export interface DebtProfile {
  /** ยอดหนี้คงเหลือที่ต้องจ่ายดอกเบี้ย */
  balance: number;
  /** ดอกเบี้ยต่อปี (%) เช่น บัตรเครดิต 18% */
  annualRate: number;
}

export type RiskLevel = "ต่ำ" | "ปานกลาง" | "สูง";

export interface AppState {
  version: 1;
  categories: Category[];
  transactions: Transaction[];
  debt: DebtProfile;
}

export type PeriodKind = "day" | "week" | "month" | "year";
