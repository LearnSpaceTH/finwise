import { PageHeader, RiskBadge } from "@/components/finance/Brand";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useOptionInputs } from "@/hooks/useOptionInputs";
import { formatTHB } from "@/lib/finance/analytics";
import { evaluateOptions, INFLATION, PROFILES, recommendedMix, type Profile } from "@/lib/finance/options";
import { cn } from "@/lib/utils";
import { Award, ChevronRight, Info, ShieldAlert } from "lucide-react";
import { useMemo } from "react";
import { Link } from "wouter";

export default function Options() {
  const { stored, update, suggested, monthly, emergencyMonths, inputs } = useOptionInputs();
  const results = useMemo(() => evaluateOptions(inputs), [inputs]);
  const mix = useMemo(() => recommendedMix(results, inputs.profile), [results, inputs.profile]);
  const best = results[0];
  const worstDownside = results.filter(r => r.option.id !== "savings" && r.option.id !== "fixed");

  return (
    <div>
      <PageHeader
        eyebrow="การตัดสินใจทางการเงิน"
        title="ทางเลือกไหนดีที่สุด?"
        description="เปรียบเทียบทางเลือกการใช้เงินส่วนเกิน โดยคำนวณจากรายรับรายจ่ายจริงของคุณ หักเงินเฟ้อ และให้น้ำหนักตามระดับการรับความเสี่ยงของคุณ"
      />

      {/* กล่องตั้งค่า */}
      <section className="paper-card p-5">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="opt-monthly">เงินที่ออม/ลงทุนได้ต่อเดือน (บาท)</Label>
            <Input
              id="opt-monthly"
              inputMode="decimal"
              className="num"
              value={stored.monthly === null ? monthly : stored.monthly}
              onChange={e => update({ monthly: Math.max(0, Number(e.target.value.replace(/[^0-9.]/g, "")) || 0) })}
            />
            <p className="text-xs text-muted-foreground">
              คำนวณจากข้อมูล: รายรับเฉลี่ย − รายจ่ายเฉลี่ย (3 เดือน) = <b className="num">{formatTHB(suggested)}</b>
              {stored.monthly !== null && (
                <button type="button" className="ml-1 text-primary underline" onClick={() => update({ monthly: null })}>
                  ใช้ค่านี้
                </button>
              )}
            </p>
          </div>
          <div className="space-y-2">
            <Label>ระยะเวลาลงทุน: {stored.years} ปี</Label>
            <Slider min={1} max={20} step={1} value={[stored.years]} onValueChange={v => update({ years: v[0] })} />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>1 ปี</span>
              <span>10 ปี</span>
              <span>20 ปี</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="opt-savings">เงินออมสำรองที่มีอยู่ (บาท)</Label>
            <Input
              id="opt-savings"
              inputMode="decimal"
              className="num"
              value={stored.savings || ""}
              placeholder="0"
              onChange={e => update({ savings: Math.max(0, Number(e.target.value.replace(/[^0-9.]/g, "")) || 0) })}
            />
            <p className="text-xs text-muted-foreground">
              คิดเป็น <b>{emergencyMonths.toFixed(1)}</b> เดือนของรายจ่ายจำเป็น (เป้าหมาย 3–6 เดือน)
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <span className="text-sm text-muted-foreground">คุณรับความเสี่ยงได้ระดับ:</span>
          <div className="inline-flex rounded-md border border-border bg-secondary p-0.5">
            {(Object.keys(PROFILES) as Profile[]).map(p => (
              <button
                key={p}
                type="button"
                onClick={() => update({ profile: p })}
                className={cn("rounded px-3 py-1 text-sm", stored.profile === p ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground")}
              >
                {PROFILES[p].label}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">ความผันผวนที่ยอมรับได้ไม่เกิน {Math.round(PROFILES[stored.profile].maxVol * 100)}%/ปี</span>
        </div>
      </section>

      {emergencyMonths < 3 && (
        <div className="risk-mid mt-4 flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>เงินสำรองฉุกเฉินยังไม่ถึง 3 เดือน แนะนำให้เก็บไว้ในทางเลือกที่ถอนได้ทันทีก่อน คะแนนด้านล่างจึงให้คะแนนพิเศษกับทางเลือกสภาพคล่องสูง</span>
        </div>
      )}

      {/* ผลลัพธ์ */}
      {best && (
        <section className="mt-6 overflow-hidden rounded-lg border-2 border-primary bg-[var(--sidebar)] text-[var(--sidebar-foreground)]">
          <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="stamp flex items-center gap-1.5 text-[11px] text-[var(--gold)]">
                <Award className="h-3.5 w-3.5" /> อันดับ 1 สำหรับคุณ
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold">{best.option.name}</h2>
              <p className="mt-1 text-sm opacity-80">{best.option.tagline}</p>
              <div className="mt-3">
                <RiskBadge level={best.risk} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm md:text-right">
              <div>
                <div className="text-xs opacity-70">คะแนนรวม</div>
                <div className="num text-3xl font-bold text-[var(--gold)]">{best.scores.total.toFixed(0)}</div>
              </div>
              <div>
                <div className="text-xs opacity-70">คาดว่าใน {inputs.years} ปี</div>
                <div className="num text-xl font-semibold">{formatTHB(best.projected)}</div>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 px-5 py-3 text-sm">
            เงินที่ใส่ทั้งหมด <b className="num">{formatTHB(best.contributed)}</b> · กำไร <b className="num">{formatTHB(best.gain)}</b> · มูลค่าจริงหลังหักเงินเฟ้อ{" "}
            <b className="num">{formatTHB(best.realProjected)}</b>
          </div>
        </section>
      )}

      {/* อันดับทั้งหมด */}
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold">อันดับทางเลือกทั้งหมด</h2>
        <div className="space-y-3">
          {results.map((r, i) => {
            const maxProjected = Math.max(...results.map(x => x.upside), 1);
            const pct = (v: number) => Math.min(100, Math.max(0, (v / maxProjected) * 100));
            return (
              <Link
                key={r.option.id}
                href={`/options/${r.option.id}`}
                className="paper-card group block p-4 transition-shadow hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "num flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-bold",
                      i === 0 ? "border-[var(--gold)] bg-[var(--gold)] text-white" : "border-border",
                    )}
                  >
                    {i + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{r.option.name}</span>
                      <RiskBadge level={r.risk} />
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      ผลตอบแทนคาดการณ์ {(r.annualReturn * 100).toFixed(1)}%/ปี · ความผันผวน {(r.option.volatility * 100).toFixed(1)}%
                    </div>

                    {/* แถบช่วงผลลัพธ์ */}
                    <div className="mt-3">
                      <div className="relative h-2 rounded-full bg-muted">
                        <div
                          className="absolute inset-y-0 rounded-full opacity-40"
                          style={{
                            left: `${pct(r.downside)}%`,
                            width: `${pct(r.upside) - pct(r.downside)}%`,
                            background: r.option.color,
                          }}
                        />
                        <div className="absolute -top-1 h-4 w-1 rounded-full bg-foreground" style={{ left: `calc(${pct(r.projected)}% - 2px)` }} />
                        <div className="absolute -top-1 h-4 w-0.5 bg-muted-foreground/60" style={{ left: `${pct(r.contributed)}%` }} />
                      </div>
                      <div className="mt-1.5 grid grid-cols-3 gap-2 text-xs">
                        <span>
                          กรณีแย่ <b className="num">{formatTHB(r.downside, { compact: true })}</b>
                        </span>
                        <span className="text-center">
                          คาดการณ์ <b className="num">{formatTHB(r.projected, { compact: true })}</b>
                        </span>
                        <span className="text-right">
                          กรณีดี <b className="num">{formatTHB(r.upside, { compact: true })}</b>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="num text-lg font-bold">{r.scores.total.toFixed(0)}</span>
                    <span className="text-[10px] text-muted-foreground">คะแนน</span>
                  </div>
                  <ChevronRight className="mt-2 hidden h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block" />
                </div>
                {r.notes.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-dashed border-border pt-2.5 text-xs text-muted-foreground">
                    {r.notes.map((n, k) => (
                      <li key={k}>• {n}</li>
                    ))}
                  </ul>
                )}
              </Link>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          <span className="mr-2 inline-block h-3 w-0.5 bg-foreground align-middle" /> คาดการณ์
          <span className="mx-2 inline-block h-3 w-0.5 bg-muted-foreground/60 align-middle" /> เงินที่ใส่ทั้งหมด
          <span className="mx-2 inline-block h-2 w-6 rounded-full bg-primary opacity-40 align-middle" /> ช่วงกรณีแย่–ดี (ผลตอบแทน ±1 ส่วนเบี่ยงเบนมาตรฐาน)
        </p>
      </section>

      {/* พอร์ตแนะนำ */}
      {mix.length > 0 && mix[0].share < 1 && (
        <section className="paper-card mt-6 p-5">
          <h2 className="text-lg font-semibold">การแบ่งเงินออมแบบ "{PROFILES[stored.profile].label}"</h2>
          <p className="mt-1 text-sm text-muted-foreground">กระจายเงิน {formatTHB(monthly)} ต่อเดือนตามสัดส่วนนี้ เพื่อลดความเสี่ยงจากการลงทุนในสินทรัพย์เดียว</p>
          <div className="mt-4 flex h-4 overflow-hidden rounded-full">
            {mix.map(m => {
              const opt = results.find(r => r.option.id === m.id)!.option;
              return <div key={m.id} style={{ width: `${m.share * 100}%`, background: opt.color }} title={opt.name} />;
            })}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {mix.map(m => {
              const opt = results.find(r => r.option.id === m.id)!.option;
              return (
                <div key={m.id} className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: opt.color }} />
                  <span className="min-w-0 flex-1 truncate">{opt.shortName}</span>
                  <span className="num text-muted-foreground">{formatTHB(monthly * m.share)}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ความเสี่ยงสรุป */}
      <section className="paper-card mt-6 p-5">
        <h2 className="text-lg font-semibold">ความเสี่ยงที่ต้องรู้</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {worstDownside.map(r => {
            const loss = r.downside < r.contributed;
            return (
              <div key={r.option.id} className="rounded-md border border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{r.option.shortName}</span>
                  <RiskBadge level={r.risk} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{r.option.mainRisks.slice(0, 2).join(" · ")}</p>
                <p className={cn("num mt-2 text-sm", loss ? "text-expense" : "text-income")}>
                  {loss ? `อาจต่ำกว่าเงินที่ใส่ ${formatTHB(r.contributed - r.downside)}` : `อย่างน้อย ${formatTHB(r.downside)}`}
                </p>
                <Link href={`/options/${r.option.id}`} className="mt-2 inline-block text-xs text-primary hover:underline">
                  รายละเอียดความเสี่ยง →
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-6 flex items-start gap-2 rounded-md border border-border bg-secondary/50 px-3.5 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          ผลตอบแทนคาดการณ์อิงค่าเฉลี่ยระยะยาวโดยประมาณ (ออมทรัพย์ 1.5%, ฝากประจำ 2.1%, ตราสารหนี้ 2.8%, ทองคำ 5%, กองทุนรวม 6%, หุ้น 8% ต่อปี) หักเงินเฟ้อ {(INFLATION * 100).toFixed(0)}% ต่อปี
          ตัวเลขไม่รวมค่าธรรมเนียมและภาษี และผลตอบแทนจริงในอดีตไม่การันตีอนาคต ใช้ประกอบการตัดสินใจเท่านั้น ไม่ใช่คำแนะนำการลงทุนเฉพาะบุคคล
        </span>
      </div>
    </div>
  );
}
