import { PageHeader } from "@/components/finance/Brand";
import { PeriodNav } from "@/components/finance/PeriodNav";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { usePeriodState } from "@/hooks/usePeriodState";
import { byCategory, formatTHB, totals, txInRange } from "@/lib/finance/analytics";
import { parseISODate, periodLabel, periodRange, previousRange, toISODate } from "@/lib/finance/period";
import { useFinance } from "@/lib/finance/store";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";

const chartConfig = { total: { label: "ยอด", color: "var(--primary)" } } satisfies ChartConfig;

function Delta({ value, invert }: { value: number; invert?: boolean }) {
  if (value === 0) return <span className="text-muted-foreground">—</span>;
  const up = value > 0;
  const bad = invert ? up : !up;
  return (
    <span className={cn("num inline-flex items-center gap-0.5 text-sm", bad ? "text-expense" : "text-income")}>
      {up ? "▲" : "▼"} {(Math.abs(value) * 100).toFixed(0)}%
    </span>
  );
}

export default function Reports() {
  const { state } = useFinance();
  const { kind, anchor, onChange } = usePeriodState("month");
  const [type, setType] = useState<"expense" | "income">("expense");
  const range = periodRange(kind, anchor);
  const prev = previousRange(range);

  const slices = useMemo(() => byCategory(state.transactions, state.categories, type, range), [state.transactions, state.categories, type, range]);
  const cur = totals(txInRange(state.transactions, range));
  const old = totals(txInRange(state.transactions, prev));
  const curTotal = type === "expense" ? cur.expense : cur.income;
  const oldTotal = type === "expense" ? old.expense : old.income;

  const cumulative = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const t of state.transactions) {
      if (t.type !== type) continue;
      byDate.set(t.date, (byDate.get(t.date) ?? 0) + t.amount);
    }
    const days = Math.max(1, Math.round((parseISODate(range.end).getTime() - parseISODate(range.start).getTime()) / 86400000) + 1);
    const curStart = parseISODate(range.start);
    const prevStart = parseISODate(prev.start);
    const curPts: { i: number; total: number }[] = [];
    const prevPts: { i: number; total: number }[] = [];
    let a = 0;
    let b = 0;
    const maxDays = 366;
    for (let i = 1; i <= Math.min(days, maxDays); i++) {
      const ds = new Date(curStart.getFullYear(), curStart.getMonth(), curStart.getDate() + i - 1);
      const dp = new Date(prevStart.getFullYear(), prevStart.getMonth(), prevStart.getDate() + i - 1);
      a += byDate.get(toISODate(ds)) ?? 0;
      b += byDate.get(toISODate(dp)) ?? 0;
      curPts.push({ i, total: a });
      prevPts.push({ i, total: b });
    }
    return curPts.map((p, idx) => ({ i: p.i, current: p.total, previous: prevPts[idx]?.total ?? 0 }));
  }, [state.transactions, range, prev, type]);

  const dailyAvg = curTotal / Math.max(1, cumulative.length);

  return (
    <div>
      <PageHeader eyebrow="สรุปผลข้อมูล" title="รายจ่ายรายหมวด" description={`${periodLabel(kind, range)} เทียบกับ ${periodLabel(kind, prev)}`} />

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <PeriodNav kind={kind} anchor={anchor} onChange={onChange} />
        <div className="inline-flex rounded-md border border-border bg-card p-0.5">
          {(["expense", "income"] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={cn("rounded px-3 py-1 text-sm", type === t ? "bg-foreground text-background" : "text-muted-foreground")}
            >
              {t === "expense" ? "รายจ่าย" : "รายรับ"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="paper-card p-4">
          <div className="text-xs text-muted-foreground">ยอดรวม{type === "expense" ? "รายจ่าย" : "รายรับ"}</div>
          <div className="num mt-1 text-2xl font-semibold">{formatTHB(curTotal)}</div>
        </div>
        <div className="paper-card p-4">
          <div className="text-xs text-muted-foreground">ช่วงก่อนหน้า</div>
          <div className="num mt-1 text-2xl font-semibold text-muted-foreground">{formatTHB(oldTotal)}</div>
        </div>
        <div className="paper-card p-4">
          <div className="text-xs text-muted-foreground">เปลี่ยนแปลง</div>
          <div className="mt-2 text-2xl">
            <Delta value={oldTotal > 0 ? (curTotal - oldTotal) / oldTotal : 0} invert={type === "expense"} />
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <section className="paper-card p-5 lg:col-span-2">
          <h2 className="mb-3 text-lg font-semibold">สะสมตลอดช่วง</h2>
          <ChartContainer config={chartConfig} className="h-60 w-full">
            <AreaChart data={cumulative}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="i" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis tickFormatter={v => formatTHB(v, { compact: true })} tickLine={false} axisLine={false} width={64} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent labelFormatter={l => `วันที่ ${l}`} formatter={v => formatTHB(Number(v))} />} />
              <Area dataKey="previous" name="ช่วงก่อน" stroke="var(--muted-foreground)" fill="var(--muted)" fillOpacity={0.4} strokeDasharray="4 4" strokeWidth={1.5} />
              <Area dataKey="current" name="ช่วงนี้" stroke={type === "expense" ? "var(--expense)" : "var(--income)"} fill={type === "expense" ? "var(--expense)" : "var(--income)"} fillOpacity={0.15} strokeWidth={2} />
            </AreaChart>
          </ChartContainer>
          <p className="mt-2 text-xs text-muted-foreground">
            เฉลี่ยวันละ {formatTHB(dailyAvg)} · {slices.length} หมวดที่มีรายการ
          </p>
        </section>

        <section className="paper-card p-5 lg:col-span-3">
          <h2 className="mb-3 text-lg font-semibold">เทียบยอดรายหมวด</h2>
          {slices.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">ไม่มีข้อมูลในช่วงนี้</p>
          ) : (
            <ChartContainer config={chartConfig} className="h-60 w-full">
              <BarChart data={slices} layout="vertical" margin={{ left: 8 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} fontSize={12} />
                <ChartTooltip content={<ChartTooltipContent formatter={v => formatTHB(Number(v))} />} />
                <Bar dataKey="previous" name="ช่วงก่อน" fill="var(--muted-foreground)" fillOpacity={0.35} radius={3} maxBarSize={10} />
                <Bar dataKey="total" name="ช่วงนี้" radius={3} maxBarSize={10}>
                  {slices.map(s => (
                    <Cell key={s.categoryId} fill={s.color} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          )}
        </section>
      </div>

      <section className="paper-card mt-5 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/60 text-left text-xs text-muted-foreground">
              <th className="px-4 py-2.5 font-medium">หมวดหมู่</th>
              <th className="px-4 py-2.5 text-right font-medium">ยอดช่วงนี้</th>
              <th className="px-4 py-2.5 text-right font-medium">สัดส่วน</th>
              <th className="px-4 py-2.5 text-right font-medium">ช่วงก่อน</th>
              <th className="px-4 py-2.5 text-right font-medium">เปลี่ยนแปลง</th>
              <th className="px-4 py-2.5 text-right font-medium">รายการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {slices.map(s => (
              <tr key={s.categoryId}>
                <td className="px-4 py-2.5">
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: s.color }} />
                  {s.name}
                </td>
                <td className="num px-4 py-2.5 text-right font-medium">{formatTHB(s.total)}</td>
                <td className="px-4 py-2.5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full" style={{ width: `${s.share * 100}%`, background: s.color }} />
                    </div>
                    <span className="num w-9 text-right">{(s.share * 100).toFixed(0)}%</span>
                  </div>
                </td>
                <td className="num px-4 py-2.5 text-right text-muted-foreground">{formatTHB(s.previous)}</td>
                <td className="px-4 py-2.5 text-right">
                  <Delta value={s.previous > 0 ? s.change : 0} invert={type === "expense"} />
                </td>
                <td className="num px-4 py-2.5 text-right text-muted-foreground">{s.count}</td>
              </tr>
            ))}
            {slices.length > 0 && (
              <tr className="bg-secondary/40 font-semibold">
                <td className="px-4 py-2.5">รวม</td>
                <td className="num px-4 py-2.5 text-right">{formatTHB(curTotal)}</td>
                <td className="px-4 py-2.5 text-right">100%</td>
                <td className="num px-4 py-2.5 text-right">{formatTHB(oldTotal)}</td>
                <td className="px-4 py-2.5 text-right">
                  <Delta value={oldTotal > 0 ? (curTotal - oldTotal) / oldTotal : 0} invert={type === "expense"} />
                </td>
                <td className="num px-4 py-2.5 text-right">{slices.reduce((a, s) => a + s.count, 0)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
