import { RiskBadge } from "@/components/finance/Brand";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useOptionInputs } from "@/hooks/useOptionInputs";
import { formatTHB } from "@/lib/finance/analytics";
import { evaluateOptions, getOption, OPTIONS, PROFILES, futureValue, type OptionId } from "@/lib/finance/options";
import { cn } from "@/lib/utils";
import { AlertOctagon, ArrowLeft, CheckCircle2, MinusCircle, Target } from "lucide-react";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Link, useParams } from "wouter";
import NotFound from "./NotFound";

const cfg = {
  contributed: { label: "เงินที่ใส่", color: "var(--muted-foreground)" },
  projected: { label: "คาดการณ์", color: "var(--primary)" },
  downside: { label: "กรณีแย่", color: "var(--expense)" },
  upside: { label: "กรณีดี", color: "var(--income)" },
} satisfies ChartConfig;

export default function OptionDetail() {
  const params = useParams<{ id: string }>();
  const valid = OPTIONS.some(o => o.id === params.id);
  const { inputs } = useOptionInputs();
  const results = useMemo(() => evaluateOptions(inputs), [inputs]);
  const result = results.find(r => r.option.id === params.id);
  const option = valid ? getOption(params.id as OptionId) : null;

  if (!valid) return <NotFound />;

  const years = Array.from(new Set([1, 3, 5, 10, 20, inputs.years])).sort((a, b) => a - b);
  const rate = option ? (option.id === "payDebt" ? inputs.debt.annualRate : option.annualReturn) : 0;
  const projection = years.map(y => ({
    year: `${y} ปี`,
    contributed: inputs.monthly * 12 * y,
    projected: Math.round(futureValue(inputs.monthly, rate, y)),
    real: Math.round(futureValue(inputs.monthly, rate, y) / Math.pow(1.03, y)),
  }));

  return (
    <div>
      <Link href="/options" className="mb-4 inline-flex items-center gap-1 text-sm text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" /> กลับไปหน้าการเปรียบเทียบ
      </Link>

      {option && (
        <>
          <header className="paper-card relative overflow-hidden p-6" style={{ borderTop: `4px solid ${option.color}` }}>
            <div className="stamp text-[11px] text-muted-foreground">รายละเอียดทางเลือก</div>
            <h1 className="mt-1 text-2xl font-bold md:text-3xl">{option.name}</h1>
            <p className="mt-1 text-muted-foreground">{option.tagline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <RiskBadge level={result?.risk ?? (option.volatility < 0.05 ? "ต่ำ" : option.volatility < 0.12 ? "ปานกลาง" : "สูง")} />
              {result && <span className="num rounded-full border border-border px-2.5 py-0.5 text-xs">คะแนน {result.scores.total.toFixed(0)} / 100</span>}
            </div>
            <p className="mt-4 max-w-3xl leading-relaxed">{option.description}</p>
          </header>

          {!result && (
            <div className="risk-mid mt-4 rounded-md border px-4 py-3 text-sm">
              คุณไม่ได้บันทึกข้อมูลหนี้ (หรือยอดหนี้เป็น 0) จึงยังไม่คำนวณผลตอบแทนของทางเลือกนี้{" "}
              <Link href="/categories" className="underline">
                ใส่ข้อมูลหนี้
              </Link>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Metric label="ผลตอบแทนคาดการณ์" value={`${(rate * 100).toFixed(1)}%`} hint="ต่อปี" />
            <Metric label="ความผันผวน" value={option.id === "payDebt" ? "0%" : `${(option.volatility * 100).toFixed(1)}%`} hint="ต่อปี" />
            <Metric label="ความคล่องตัว" value={`${Math.round(option.liquidity * 100)}%`} hint={option.liquidity >= 0.9 ? "ถอนได้ทันที" : option.liquidity >= 0.6 ? "ถอนได้บางเงื่อนไข" : "ล็อกระยะเวลาส่วนหนึ่ง"} />
            <Metric label="ระยะเวลาที่แนะนำ" value={option.minHorizon === 0 ? "ทันที" : `${option.minHorizon} ปี`} hint="อย่างน้อย" />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <section className="paper-card p-5">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <CheckCircle2 className="h-5 w-5 text-income" /> ข้อดี
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {option.pros.map(p => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-income" />
                    {p}
                  </li>
                ))}
              </ul>
              <h2 className="mt-6 flex items-center gap-2 text-lg font-semibold">
                <MinusCircle className="h-5 w-5 text-expense" /> ข้อเสีย
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {option.cons.map(p => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-expense" />
                    {p}
                  </li>
                ))}
              </ul>
            </section>

            <section className="paper-card border-expense/30 p-5">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <AlertOctagon className="h-5 w-5 text-expense" /> ความเสี่ยงสำคัญ
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {option.mainRisks.map(r => (
                  <span key={r} className="rounded-md border border-expense/25 bg-expense/5 px-2.5 py-1 text-xs">
                    {r}
                  </span>
                ))}
              </div>
              <h2 className="mt-6 text-lg font-semibold">ข้อควรระวัง</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {option.cautions.map(p => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    {p}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-start gap-2 rounded-md bg-secondary/70 p-3 text-sm">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <b>เหมาะกับ: </b>
                  {option.suitableFor}
                </span>
              </div>
            </section>
          </div>

          {result && (
            <>
              <section className="paper-card mt-5 p-5">
                <h2 className="text-lg font-semibold">
                  สถานการณ์จำลอง: ออม {formatTHB(inputs.monthly)} ต่อเดือน
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Scenario label={`คาดการณ์ ${inputs.years} ปี`} value={formatTHB(result.projected)} tone="neutral" />
                  <Scenario label="กรณีแย่ (ผลตอบแทน −1σ)" value={formatTHB(result.downside)} tone={result.downside < result.contributed ? "bad" : "good"} />
                  <Scenario label="กรณีดี (ผลตอบแทน +1σ)" value={formatTHB(result.upside)} tone="good" />
                  <Scenario label="มูลค่าจริงหลังหักเงินเฟ้อ 3%" value={formatTHB(result.realProjected)} tone="neutral" />
                </div>
                {result.downside < result.contributed && (
                  <p className="mt-3 text-sm text-expense">
                    ในกรณีแย่ คุณอาจได้เงินน้อยกว่าที่ใส่ไป {formatTHB(result.contributed - result.downside)} — ต้องเตรียมใจรับความผันผวนนี้ได้
                  </p>
                )}
              </section>

              <section className="paper-card mt-5 p-5">
                <h2 className="text-lg font-semibold">การเติบโตตามระยะเวลา</h2>
                <ChartContainer config={cfg} className="mt-3 h-64 w-full">
                  <BarChart data={projection}>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis dataKey="year" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickFormatter={v => formatTHB(v, { compact: true })} tickLine={false} axisLine={false} width={72} fontSize={12} />
                    <ChartTooltip content={<ChartTooltipContent formatter={v => formatTHB(Number(v))} />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="contributed" fill="var(--color-contributed)" radius={[3, 3, 0, 0]} maxBarSize={22} />
                    <Bar dataKey="projected" fill={option.color} radius={[3, 3, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ChartContainer>
              </section>

              <section className="paper-card mt-5 p-5">
                <h2 className="text-lg font-semibold">ที่มาของคะแนน ({PROFILES[inputs.profile].label})</h2>
                <div className="mt-4 space-y-3">
                  <ScoreBar label="ผลตอบแทนหลังเงินเฟ้อ" score={result.scores.ret} weight={PROFILES[inputs.profile].weights.ret} />
                  <ScoreBar label="ความปลอดภัย (ต่ำผันผวน = สูง)" score={result.scores.risk} weight={PROFILES[inputs.profile].weights.risk} />
                  <ScoreBar label="ความคล่องตัว" score={result.scores.liq} weight={PROFILES[inputs.profile].weights.liq} />
                </div>
                {result.notes.length > 0 && (
                  <ul className="mt-4 space-y-1 border-t border-dashed border-border pt-3 text-sm text-muted-foreground">
                    {result.notes.map((n, i) => (
                      <li key={i}>• {n}</li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}

          <section className="mt-5">
            <h2 className="mb-3 text-lg font-semibold">ทางเลือกอื่น</h2>
            <div className="flex flex-wrap gap-2">
              {OPTIONS.filter(o => o.id !== option.id).map(o => (
                <Link key={o.id} href={`/options/${o.id}`} className="rounded-md border border-border bg-card px-3 py-1.5 text-sm hover:border-primary">
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: o.color }} />
                  {o.shortName}
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="paper-card p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="num mt-1 text-xl font-semibold">{value}</div>
      <div className="text-[11px] text-muted-foreground">{hint}</div>
    </div>
  );
}

function Scenario({ label, value, tone }: { label: string; value: string; tone: "good" | "bad" | "neutral" }) {
  return (
    <div className={cn("rounded-md border p-3", tone === "bad" ? "border-expense/30 bg-expense/5" : tone === "good" ? "border-income/30 bg-income/5" : "border-border")}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="num mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}

function ScoreBar({ label, score, weight }: { label: string; score: number; weight: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="num text-muted-foreground">
          {score.toFixed(0)} × น้ำหนัก {(weight * 100).toFixed(0)}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}
