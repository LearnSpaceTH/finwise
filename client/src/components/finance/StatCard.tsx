import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  hint,
  change,
  changeText,
  goodWhenUp,
  tone,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  change?: number | null; // สัดส่วน เช่น 0.12 = +12%
  changeText?: string;
  goodWhenUp?: boolean;
  tone?: "income" | "expense" | "balance" | "neutral";
  icon?: ReactNode;
}) {
  const hasChange = typeof change === "number" && Number.isFinite(change);
  const up = hasChange && (change as number) > 0.005;
  const down = hasChange && (change as number) < -0.005;
  const positive = goodWhenUp === undefined ? up : up === goodWhenUp;
  const toneBar =
    tone === "income"
      ? "bg-income"
      : tone === "expense"
        ? "bg-expense"
        : tone === "balance"
          ? "bg-gold"
          : "bg-primary";

  return (
    <div className="paper-card relative overflow-hidden p-4">
      <div className={cn("absolute inset-y-0 left-0 w-1", toneBar)} />
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        {icon}
      </div>
      <div className="num mt-2 text-xl font-semibold tracking-tight md:text-2xl">{value}</div>
      <div className="mt-1.5 flex min-h-5 items-center gap-1.5 text-xs">
        {hasChange ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-medium",
              positive ? "text-income" : "text-expense",
            )}
          >
            {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : down ? <ArrowDownRight className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
            {changeText ?? `${(Math.abs(change as number) * 100).toFixed(up || down ? 0 : 1)}%`}
          </span>
        ) : null}
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </div>
    </div>
  );
}

export function pctChange(cur: number, prev: number): number | null {
  if (prev === 0) return cur === 0 ? 0 : null;
  return (cur - prev) / Math.abs(prev);
}
