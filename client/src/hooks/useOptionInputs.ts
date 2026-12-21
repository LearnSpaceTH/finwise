import { useFinance } from "@/lib/finance/store";
import { monthlyAverages } from "@/lib/finance/analytics";
import { toISODate } from "@/lib/finance/period";
import type { OptionInputs, Profile } from "@/lib/finance/options";
import { useEffect, useMemo, useState } from "react";

const KEY = "finwise-option-inputs-v1";

export interface StoredInputs {
  monthly: number | null; // null = ใช้ค่าเฉลี่ยจากข้อมูล
  years: number;
  profile: Profile;
  savings: number; // เงินออมสำรองที่มีอยู่ (บาท)
}

const DEFAULTS: StoredInputs = { monthly: null, years: 5, profile: "balanced", savings: 0 };

export function useOptionInputs() {
  const { state } = useFinance();
  const [stored, setStored] = useState<StoredInputs>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
    } catch {
      return DEFAULTS;
    }
  });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(stored));
  }, [stored]);

  const avg = useMemo(() => monthlyAverages(state.transactions, state.categories, toISODate(new Date()), 3), [state.transactions, state.categories]);
  const suggested = Math.max(0, Math.round(avg.income - avg.expense));
  const monthly = stored.monthly ?? suggested;
  const emergencyMonths = avg.essentialExpense > 0 ? stored.savings / avg.essentialExpense : 0;

  const inputs: OptionInputs = { monthly, years: stored.years, profile: stored.profile, debt: state.debt, emergencyMonths };

  return {
    stored,
    update: (patch: Partial<StoredInputs>) => setStored(s => ({ ...s, ...patch })),
    suggested,
    avg,
    monthly,
    emergencyMonths,
    inputs,
  };
}
