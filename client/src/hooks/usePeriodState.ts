import { toISODate } from "@/lib/finance/period";
import type { PeriodKind } from "@/lib/finance/types";
import { useCallback, useState } from "react";

export function usePeriodState(initialKind: PeriodKind = "month") {
  const [kind, setKind] = useState<PeriodKind>(initialKind);
  const [anchor, setAnchor] = useState<string>(() => toISODate(new Date()));
  const onChange = useCallback((k: PeriodKind, a: string) => {
    setKind(k);
    setAnchor(a);
  }, []);
  return { kind, anchor, onChange };
}
