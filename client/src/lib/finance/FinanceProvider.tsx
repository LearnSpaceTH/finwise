import { nanoid } from "nanoid";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { FinanceContext, loadState, normalize, sampleState, saveState, STORAGE_KEY, type FinanceContextValue } from "./store";
import type { AppState, Category, Transaction } from "./types";

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());

  useEffect(() => {
    saveState(state);
  }, [state]);

  // ซิงก์ข้ามแท็บ
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(normalize(JSON.parse(e.newValue)));
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addTransaction = useCallback((t: Omit<Transaction, "id" | "createdAt">) => {
    setState(s => ({ ...s, transactions: [{ ...t, id: nanoid(10), createdAt: Date.now() }, ...s.transactions] }));
  }, []);

  const updateTransaction = useCallback((id: string, t: Omit<Transaction, "id" | "createdAt">) => {
    setState(s => ({ ...s, transactions: s.transactions.map(x => (x.id === id ? { ...x, ...t } : x)) }));
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setState(s => ({ ...s, transactions: s.transactions.filter(x => x.id !== id) }));
  }, []);

  const addCategory = useCallback((c: Omit<Category, "id">) => {
    setState(s => ({ ...s, categories: [...s.categories, { ...c, id: `cat-${nanoid(6)}` }] }));
  }, []);

  const updateCategory = useCallback((id: string, c: Omit<Category, "id">) => {
    setState(s => ({ ...s, categories: s.categories.map(x => (x.id === id ? { ...c, id } : x)) }));
  }, []);

  const deleteCategory = useCallback((id: string, moveToId: string) => {
    setState(s => ({
      ...s,
      categories: s.categories.filter(x => x.id !== id),
      transactions: s.transactions.map(t => (t.categoryId === id ? { ...t, categoryId: moveToId } : t)),
    }));
  }, []);

  const setDebt = useCallback((balance: number, annualRate: number) => {
    setState(s => ({ ...s, debt: { balance, annualRate } }));
  }, []);

  const loadSample = useCallback(() => setState(sampleState()), []);
  const clearAll = useCallback(() => setState(s => ({ ...s, transactions: [] })), []);
  const importState = useCallback((json: string) => setState(normalize(JSON.parse(json))), []);

  const value = useMemo<FinanceContextValue>(
    () => ({
      state,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addCategory,
      updateCategory,
      deleteCategory,
      setDebt,
      loadSample,
      clearAll,
      importState,
    }),
    [state, addTransaction, updateTransaction, deleteTransaction, addCategory, updateCategory, deleteCategory, setDebt, loadSample, clearAll, importState],
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}
