import { describe, expect, it } from "vitest";
import { byCategory, monthlyAverages, totals } from "../client/src/lib/finance/analytics";
import { periodRange, previousRange, shiftAnchor } from "../client/src/lib/finance/period";
import { evaluateOptions, futureValue, recommendedMix, riskLevel } from "../client/src/lib/finance/options";
import { sampleState } from "../client/src/lib/finance/store";
import type { Transaction } from "../client/src/lib/finance/types";

const tx = (date: string, type: Transaction["type"], amount: number, categoryId = "c"): Transaction => ({
  id: `${date}-${amount}-${Math.random()}`,
  date,
  type,
  amount,
  categoryId,
  createdAt: 0,
});

describe("periodRange", () => {
  it("คำนวณสัปดาห์เริ่มวันจันทร์", () => {
    // 21 ธ.ค. 2026 เป็นวันจันทร์
    expect(periodRange("week", "2026-12-23")).toEqual({ start: "2026-12-21", end: "2026-12-27" });
  });
  it("คำนวณเดือนและปี และรองรับการเลื่อน", () => {
    expect(periodRange("month", "2026-02-15")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(periodRange("year", "2026-07-01")).toEqual({ start: "2026-01-01", end: "2026-12-31" });
    expect(shiftAnchor("month", "2026-01-15", -1)).toBe("2025-12-15");
  });
  it("ช่วงก่อนหน้ามีความยาวเท่ากัน", () => {
    expect(previousRange({ start: "2026-03-01", end: "2026-03-31" })).toEqual({ start: "2026-01-29", end: "2026-02-28" });
  });
});

describe("analytics", () => {
  it("สรุปรายรับรายจ่ายและอัตราการออม", () => {
    const r = periodRange("month", "2026-03-10");
    const t = totals([tx("2026-03-02", "income", 10000), tx("2026-03-03", "expense", 4000)]);
    expect(r.start).toBe("2026-03-01");
    expect(t).toMatchObject({ income: 10000, expense: 4000, balance: 6000 });
    expect(t.savingsRate).toBeCloseTo(0.6);
  });

  it("เปรียบเทียบยอดรายหมวดกับช่วงก่อน", () => {
    const cats = [
      { id: "food", name: "อาหาร", type: "expense" as const, color: "#000" },
      { id: "fun", name: "เที่ยว", type: "expense" as const, color: "#111" },
    ];
    const range = periodRange("month", "2026-03-10");
    const txs = [
      tx("2026-03-05", "expense", 300, "food"),
      tx("2026-03-06", "expense", 200, "fun"),
      tx("2026-02-05", "expense", 200, "food"),
      tx("2026-02-06", "expense", 200, "fun"),
    ];
    const s = byCategory(txs, cats, "expense", range);
    expect(s[0]).toMatchObject({ categoryId: "food", total: 300, previous: 200 });
    expect(s[0].share).toBeCloseTo(0.6);
    expect(s[0].change).toBeCloseTo(0.5);
  });

  it("ค่าเฉลี่ยรายเดือนคำนวณจากข้อมูลตัวอย่างได้", () => {
    const state = sampleState(new Date(2026, 11, 21));
    const avg = monthlyAverages(state.transactions, state.categories, "2026-12-21", 3);
    expect(avg.income).toBeGreaterThan(25000);
    expect(avg.expense).toBeGreaterThan(0);
    expect(avg.essentialExpense).toBeGreaterThan(0);
    expect(avg.essentialExpense).toBeLessThan(avg.expense);
  });
});

describe("options engine", () => {
  it("futureValue คำนวณดอกเบี้ยทบต้นถูกต้อง", () => {
    // 0% = ผลรวมเงินใส่
    expect(futureValue(1000, 0, 5)).toBe(60000);
    // 12%/ปี ทบรายเดือน 12 เดือน ออม 1000/เดือน = 1000 * ((1.01^12 - 1)/0.01)
    const i = Math.pow(1.12, 1 / 12) - 1;
    expect(futureValue(1000, 0.12, 1)).toBeCloseTo(1000 * ((Math.pow(1 + i, 12) - 1) / i), 4);
  });

  it("จัดระดับความเสี่ยงตามความผันผวน", () => {
    expect(riskLevel(0.002)).toBe("ต่ำ");
    expect(riskLevel(0.08)).toBe("ปานกลาง");
    expect(riskLevel(0.2)).toBe("สูง");
  });

  it("คนระมัดระวังได้ทางเลือกความเสี่ยงต่ำอันดับ 1", () => {
    const r = evaluateOptions({ monthly: 5000, years: 5, profile: "conservative", debt: { balance: 0, annualRate: 0.18 }, emergencyMonths: 6 });
    expect(r.length).toBe(6); // ไม่มีตัวเลือกชำระหนี้เมื่อไม่มีหนี้
    expect(["savings", "fixed", "govbond"]).toContain(r[0].option.id);
    expect(r.find(x => x.option.id === "stocks")!.risk).toBe("สูง");
  });

  it("หนี้ดอกเบี้ยสูงถูกจัดอันดับต้นเมื่อมีหนี้", () => {
    const r = evaluateOptions({ monthly: 5000, years: 5, profile: "balanced", debt: { balance: 50000, annualRate: 0.18 }, emergencyMonths: 6 });
    expect(r[0].option.id).toBe("payDebt");
    const debt = r[0];
    expect(debt.annualReturn).toBe(0.18);
    expect(debt.notes.join(" ")).toContain("18.0%");
  });

  it("หุ้นมีความเสี่ยงกรณีแย่ต่ำกว่าเงินที่ใส่", () => {
    const r = evaluateOptions({ monthly: 3000, years: 5, profile: "balanced", debt: { balance: 0, annualRate: 0.1 }, emergencyMonths: 6 });
    const stocks = r.find(x => x.option.id === "stocks")!;
    expect(stocks.downside).toBeLessThan(stocks.contributed);
    expect(stocks.realProjected).toBeLessThan(stocks.projected);
    expect(r.map(x => x.scores.total)).toEqual([...r.map(x => x.scores.total)].sort((a, b) => b - a));
  });

  it("แนะนำพอร์ตผสมสำหรับโหมดสมดุล", () => {
    const r = evaluateOptions({ monthly: 3000, years: 5, profile: "balanced", debt: { balance: 0, annualRate: 0.1 }, emergencyMonths: 6 });
    const mix = recommendedMix(r, "balanced");
    expect(mix.reduce((a, m) => a + m.share, 0)).toBeCloseTo(1);
    expect(mix.some(m => m.id === "mutual")).toBe(true);
  });
});
