import { cn } from "@/lib/utils";
import type { RiskLevel } from "@/lib/finance/types";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} aria-hidden>
      <rect x="2" y="3" width="28" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
      <line x1="2" y1="11" x2="30" y2="11" stroke="currentColor" strokeWidth="2" />
      <line x1="9" y1="3" x2="9" y2="29" stroke="currentColor" strokeWidth="2" />
      <circle cx="19.5" cy="19.5" r="4" fill="var(--gold)" />
    </svg>
  );
}

export function Wordmark({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className={inverted ? "text-[var(--sidebar-foreground)]" : "text-primary"} />
      <div className="leading-none">
        <div className={cn("font-display text-lg font-bold", inverted ? "text-[var(--sidebar-foreground)]" : "text-foreground")}>
          สมุดบัญชี
        </div>
        <div className={cn("stamp mt-1 text-[9px]", inverted ? "text-[var(--gold)]" : "text-gold")}>FINWISE LEDGER</div>
      </div>
    </div>
  );
}

const RISK_CLASS: Record<RiskLevel, string> = {
  ต่ำ: "risk-low",
  ปานกลาง: "risk-mid",
  สูง: "risk-high",
};

export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        RISK_CLASS[level],
        className,
      )}
    >
      <span className="flex gap-0.5" aria-hidden>
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              (level === "ต่ำ" && i === 0) || (level === "ปานกลาง" && i <= 1) || level === "สูง" ? "bg-current" : "bg-current/20",
            )}
          />
        ))}
      </span>
      เสี่ยง{level}
    </span>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-border pb-5 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="stamp text-[11px] font-medium text-gold">{eyebrow}</div>
        <h1 className="mt-1 text-2xl font-bold md:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
