import { ChevronLeft, ChevronRight } from "lucide-react";
import { periodLabel, periodRange, shiftAnchor, toISODate } from "@/lib/finance/period";
import type { PeriodKind } from "@/lib/finance/types";
import { cn } from "@/lib/utils";

const KINDS: { id: PeriodKind; label: string }[] = [
  { id: "day", label: "วัน" },
  { id: "week", label: "สัปดาห์" },
  { id: "month", label: "เดือน" },
  { id: "year", label: "ปี" },
];

export function PeriodNav({
  kind,
  anchor,
  onChange,
}: {
  kind: PeriodKind;
  anchor: string;
  onChange: (kind: PeriodKind, anchor: string) => void;
}) {
  const range = periodRange(kind, anchor);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-md border border-border bg-card p-0.5" role="tablist" aria-label="ช่วงเวลา">
        {KINDS.map(k => (
          <button
            key={k.id}
            type="button"
            role="tab"
            aria-selected={kind === k.id}
            onClick={() => onChange(k.id, anchor)}
            className={cn(
              "rounded px-3 py-1 text-sm transition-colors",
              kind === k.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {k.label}
          </button>
        ))}
      </div>
      <div className="flex items-center rounded-md border border-border bg-card">
        <button
          type="button"
          aria-label="ช่วงก่อนหน้า"
          className="px-2 py-1.5 text-muted-foreground hover:text-foreground"
          onClick={() => onChange(kind, shiftAnchor(kind, anchor, -1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-[8.5rem] px-1 text-center text-sm font-medium">{periodLabel(kind, range)}</span>
        <button
          type="button"
          aria-label="ช่วงถัดไป"
          className="px-2 py-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
          disabled={range.end >= toISODate(new Date())}
          onClick={() => onChange(kind, shiftAnchor(kind, anchor, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
