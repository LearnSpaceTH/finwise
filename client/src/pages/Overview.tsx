import { PageHeader, RiskBadge } from "@/components/finance/Brand";
import { PeriodNav } from "@/components/finance/PeriodNav";
import { pctChange, StatCard } from "@/components/finance/StatCard";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { usePeriodState } from "@/hooks/usePeriodState";
import { byCategory, dailyInMonth, formatTHB, monthlyAverages, monthlyTrend, totals, txInRange } from "@/lib/finance/analytics";
import { formatThaiShortDate, parseISODate, periodLabel, periodRange, previousRange, toISODate } from "@/lib/finance/period";
import { useFinance } from "@/lib/finance/store";
import { evaluateOptions } from "@/lib/finance/options";
import { AlertTriangle, ArrowRight, Compass, ShieldCheck, TrendingUp } from "lucide-react";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link } from "wouter";

const trendConfig = {
  income: { label: "รายรับ", color: "var(--income)" },
  expense: { label: "รายจ่าย", color: "var(--expense)" },
} satisfies ChartConfig;

export default function Overview() {
  const { state } = useFinance();
  const { kind, anchor, onChange } = usePeriodState("month");
  const range = periodRange(kind, anchor);
  const prev = previousRange(range);

  const cur = useMemo(() => totals(txInRange(state.transactions, range)), [state.transactions, range]);
  const old = useMemo(() => totals(txInRange(state.transactions, prev)), [state.transactions, prev]);
  const trend = useMemo(() => monthlyTrend(state.transactions, anchor, 6), [state.transactions, anchor]);
  const expenseSlices = useMemo(
    () => byCategory(state.transactions, state.categories, "expense", range).slice(0, 7),
    [state.transactions, state.categories, range],
  );
  const daily = useMemo(() => dailyInMonth(state.transactions, anchor), [state.transactions, anchor]);
  const recent = useMemo(() => [...state.transactions].sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1)).slice(0, 6), [state.transactions]);

  const avg = monthlyAverages(state.transactions, state.categories, anchor, 3);
  const monthlySurplus = Math.max(0, Math.round(avg.income - avg.expense));
  const emergencyMonths = avg.essentialExpense > 0 ? cur.balance / avg.essentialExpense : 0;
  const best = evaluateOptions({ monthly: monthlySurplus || 1000, years: 5, profile: "balanced", debt: state.debt, emergencyMonths })[0];

  const insights: { tone: "warn" | "ok" | "info"; text: React.ReactNode }[] = [];
  if (emergencyMonths < 3) {
    insights.push({ tone: "warn", text: <>เงินสำรองฉุกเฉินประมาณ {emergencyMonths.toFixed(1)} เดือน ควรสะสมให้ครบ 3–6 เดือนก่อนลงทุนเสี่ยง</> });
  } else {
    insights.push({ tone: "ok", text: <>เงินสำรองฉุกเฉินประมาณ {emergencyMonths.toFixed(1)} เดือน อยู่ในเกณฑ์ปลอดภัย</> });
  }
  const biggest = expenseSlices[0];
  if (biggest && biggest.previous > 0 && biggest.change > 0.2) {
    insights.push({ tone: "warn", text: <>หมวด "{biggest.name}" เพิ่มขึ้น {(biggest.change * 100).toFixed(0)}% เทียบช่วงก่อน ({formatTHB(biggest.total)})</> });
  }
  if (cur.income > 0 && cur.savingsRate < 0.1) {
    insights.push({ tone: "warn", text: <>อัตราการออม {(cur.savingsRate * 100).toFixed(0)}% ต่ำกว่าเป้า 10%</> });
  } else if (cur.income > 0) {
    insights.push({ tone: "ok", text: <>อัตราการออม {(cur.savingsRate * 100).toFixed(0)}% ดีกว่าเป้า 10%</> });
  }

  return (
    <div>
      <PageHeader
        eyebrow={periodLabel(kind, range)}
        title="ภาพรวมการเงิน"
        description="สรุปสถานะการเงินของคุณในแต่ละช่วงเวลา เลื่อนเพื่อดูช่วงอื่นได้"
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PeriodNav kind={kind} anchor={anchor} onChange={onChange} />
        <Link href="/options">
          <Button variant="outline" size="sm">
            <Compass className="h-4 w-4" /> วิเคราะห์ทางเลือกที่ดีที่สุด
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="รายรับรวม"
          tone="income"
          value={formatTHB(cur.income)}
          change={pctChange(cur.income, old.income)}
          goodWhenUp
          hint="เทียบช่วงก่อน"
          icon={<TrendingUp className="h-4 w-4 text-income" />}
        />
        <StatCard
          label="รายจ่ายรวม"
          tone="expense"
          value={formatTHB(cur.expense)}
          change={pctChange(cur.expense, old.expense)}
          goodWhenUp={false}
          hint="เทียบช่วงก่อน"
        />
        <StatCard label="ยอดคงเหลือ" tone="balance" value={formatTHB(cur.balance)} hint={`${cur.txCount} รายการ`} />
        <StatCard
          label="อัตราการออม"
          tone="neutral"
          value={cur.income > 0 ? `${(cur.savingsRate * 100).toFixed(1)}%` : "—"}
          change={cur.income > 0 && old.income > 0 ? (cur.savingsRate - old.savingsRate) : null}
          changeText={`${((cur.savingsRate - old.savingsRate) * 100).toFixed(1)} pt`}
          goodWhenUp
          hint="ของรายรับ"
        />
      </div>

      {/* ข้อสังเกต */}
      <section className="mt-6 space-y-2" aria-label="ข้อสังเกต">
        {insights.map((ins, i) => (
          <div
            key={i}
            className={`flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm ${
              ins.tone === "warn" ? "risk-mid" : "risk-low"
            }`}
          >
            {ins.tone === "warn" ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>{ins.text}</span>
          </div>
        ))}
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        {/* แนวโน้ม */}
        <section className="paper-card p-5 lg:col-span-3">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">แนวโน้ม 6 เดือน</h2>
            <span className="stamp text-[10px] text-muted-foreground">รายรับ / รายจ่าย</span>
          </div>
          <ChartContainer config={trendConfig} className="h-64 w-full">
            <BarChart data={trend} barGap={4}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis tickFormatter={v => formatTHB(v, { compact: true })} tickLine={false} axisLine={false} width={70} fontSize={12} />
              <ChartTooltip content={<ChartTooltipContent formatter={v => formatTHB(Number(v))} />} />
              <Bar dataKey="income" fill="var(--color-income)" radius={[3, 3, 0, 0]} maxBarSize={26} />
              <Bar dataKey="expense" fill="var(--color-expense)" radius={[3, 3, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ChartContainer>
          <ChartLegend content={<ChartLegendContent />} />
        </section>

        {/* สัดส่วนรายจ่าย */}
        <section className="paper-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">สัดส่วนรายจ่าย</h2>
            <Link href="/reports" className="text-xs text-primary hover:underline">
              ดูทั้งหมด
            </Link>
          </div>
          {expenseSlices.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">ยังไม่มีรายจ่ายในช่วงนี้</p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="relative mx-auto h-48 w-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expenseSlices} dataKey="total" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={1} strokeWidth={1}>
                      {expenseSlices.map(s => (
                        <Cell key={s.categoryId} fill={s.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={v => formatTHB(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] text-muted-foreground">รายจ่ายรวม</span>
                  <span className="num text-sm font-semibold">{formatTHB(cur.expense, { compact: true })}</span>
                </div>
              </div>
              <ul className="space-y-1.5">
                {expenseSlices.slice(0, 5).map(s => (
                  <li key={s.categoryId} className="flex items-center gap-2 text-sm">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                    <span className="min-w-0 flex-1 truncate">{s.name}</span>
                    <span className="num text-muted-foreground">{(s.share * 100).toFixed(0)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        {/* รายการล่าสุด */}
        <section className="paper-card p-5 lg:col-span-3">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">รายการล่าสุด</h2>
            <Link href="/transactions" className="text-xs text-primary hover:underline">
              ดูทั้งหมด
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">ยังไม่มีรายการ กดปุ่ม "บันทึกรายการ" เพื่อเริ่ม</p>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map(t => {
                const c = state.categories.find(x => x.id === t.categoryId);
                return (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c?.color ?? "#94a3b8" }} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{t.note || c?.name || "ไม่ระบุ"}</div>
                      <div className="text-xs text-muted-foreground">
                        {c?.name} · {formatThaiShortDate(t.date)}
                      </div>
                    </div>
                    <span className={`num text-sm font-semibold ${t.type === "income" ? "text-income" : "text-expense"}`}>
                      {t.type === "income" ? "+" : "−"}
                      {formatTHB(t.amount)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* รายวัน + ทางเลือกแนะนำ */}
        <div className="space-y-5 lg:col-span-2">
          <section className="paper-card p-5">
            <h2 className="mb-3 text-lg font-semibold">รายจ่ายรายวัน</h2>
            <div className="flex h-32 items-end gap-[3px]">
              {daily.map(d => {
                const max = Math.max(...daily.map(x => x.expense), 1);
                const h = Math.max(2, (d.expense / max) * 100);
                const isToday = d.date === toISODate(new Date());
                return (
                  <div
                    key={d.date}
                    title={`${parseISODate(d.date).getDate()} · ${formatTHB(d.expense)}`}
                    className={`flex-1 rounded-t-sm ${isToday ? "bg-gold" : "bg-primary/60"}`}
                    style={{ height: `${h}%` }}
                  />
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
              <span>วันที่ 1</span>
              <span>วันที่ {daily.length}</span>
            </div>
          </section>

          {best && (
            <Link href="/options" className="paper-card block p-5 transition-shadow hover:shadow-md">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Compass className="h-4 w-4 text-gold" /> ทางเลือกอันดับ 1 (สมมติออม {formatTHB(monthlySurplus || 1000)}/เดือน)
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="font-display text-lg font-semibold">{best.option.shortName}</span>
                <RiskBadge level={best.risk} />
              </div>
              <div className="mt-1 text-sm text-muted-foreground">คาดว่าใน 5 ปีได้ {formatTHB(best.projected)}</div>
              <div className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                ดูการเปรียบเทียบ <ArrowRight className="h-4 w-4" />
              </div>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
