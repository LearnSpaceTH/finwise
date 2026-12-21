import { PageHeader } from "@/components/finance/Brand";
import { PeriodNav } from "@/components/finance/PeriodNav";
import { TransactionDialog } from "@/components/finance/TransactionDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePeriodState } from "@/hooks/usePeriodState";
import { formatTHB, totals, txInRange } from "@/lib/finance/analytics";
import { formatThaiShortDate, periodLabel, periodRange } from "@/lib/finance/period";
import { useFinance } from "@/lib/finance/store";
import type { Transaction, TxType } from "@/lib/finance/types";
import { cn } from "@/lib/utils";
import { Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

function toCSV(txs: Transaction[], nameOf: (id: string) => string) {
  const rows = [["วันที่", "ประเภท", "หมวดหมู่", "จำนวนเงิน", "หมายเหตุ"]];
  for (const t of txs) {
    rows.push([t.date, t.type === "income" ? "รายรับ" : "รายจ่าย", nameOf(t.categoryId), String(t.amount), t.note ?? ""]);
  }
  return rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
}

export default function Transactions() {
  const { state, deleteTransaction } = useFinance();
  const { kind, anchor, onChange } = usePeriodState("month");
  const range = periodRange(kind, anchor);
  const [typeFilter, setTypeFilter] = useState<TxType | "all">("all");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const catName = (id: string) => state.categories.find(c => c.id === id)?.name ?? "ไม่ระบุ";

  const inPeriod = useMemo(() => txInRange(state.transactions, range), [state.transactions, range]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inPeriod
      .filter(t => typeFilter === "all" || t.type === typeFilter)
      .filter(t => catFilter === "all" || t.categoryId === catFilter)
      .filter(t => !q || (t.note ?? "").toLowerCase().includes(q) || catName(t.categoryId).toLowerCase().includes(q))
      .sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
  }, [inPeriod, typeFilter, catFilter, query]); // eslint-disable-line react-hooks/exhaustive-deps

  const sum = totals(filtered);
  const groups = useMemo(() => {
    const m = new Map<string, Transaction[]>();
    for (const t of filtered) {
      const arr = m.get(t.date) ?? [];
      arr.push(t);
      m.set(t.date, arr);
    }
    return Array.from(m.entries());
  }, [filtered]);

  const exportCSV = () => {
    const csv = toCSV(inPeriod, catName);
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `transactions-${range.start}-${range.end}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("ส่งออกไฟล์ CSV แล้ว");
  };

  return (
    <div>
      <PageHeader
        eyebrow="สมุดรายการ"
        title="รายรับรายจ่าย"
        description={periodLabel(kind, range)}
        actions={
          <>
            <Button variant="outline" onClick={exportCSV} disabled={inPeriod.length === 0}>
              <Download className="h-4 w-4" /> ส่งออก CSV
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> บันทึกรายการ
            </Button>
          </>
        }
      />

      <div className="mb-4">
        <PeriodNav kind={kind} anchor={anchor} onChange={onChange} />
      </div>

      <div className="mb-4 flex flex-col gap-2 md:flex-row">
        <div className="inline-flex rounded-md border border-border bg-card p-0.5">
          {(["all", "income", "expense"] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={cn(
                "rounded px-3 py-1 text-sm",
                typeFilter === t ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t === "all" ? "ทั้งหมด" : t === "income" ? "รายรับ" : "รายจ่าย"}
            </button>
          ))}
        </div>
        <select
          value={catFilter}
          onChange={e => setCatFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-card px-3 text-sm"
          aria-label="กรองตามหมวดหมู่"
        >
          <option value="all">ทุกหมวดหมู่</option>
          {state.categories
            .filter(c => typeFilter === "all" || c.type === typeFilter)
            .map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
        <div className="relative md:ml-auto md:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="ค้นหาหมายเหตุหรือหมวด" value={query} onChange={e => setQuery(e.target.value)} className="pl-8" />
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <span>
          รายรับ <b className="num text-income">{formatTHB(sum.income)}</b>
        </span>
        <span>
          รายจ่าย <b className="num text-expense">{formatTHB(sum.expense)}</b>
        </span>
        <span>
          คงเหลือ <b className="num">{formatTHB(sum.balance)}</b>
        </span>
        <span className="text-muted-foreground">{sum.txCount} รายการ</span>
      </div>

      <div className="paper-card overflow-hidden">
        {groups.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-muted-foreground">ไม่พบรายการในช่วงนี้</p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> เพิ่มรายการแรก
            </Button>
          </div>
        ) : (
          groups.map(([date, txs]) => {
            const day = totals(txs);
            return (
              <div key={date}>
                <div className="flex items-center justify-between border-b border-border bg-secondary/60 px-4 py-1.5 text-xs">
                  <span className="font-medium">{formatThaiShortDate(date)}</span>
                  <span className="num text-muted-foreground">
                    {day.income > 0 && <span className="mr-2 text-income">+{formatTHB(day.income)}</span>}
                    {day.expense > 0 && <span className="text-expense">−{formatTHB(day.expense)}</span>}
                  </span>
                </div>
                <ul className="divide-y divide-border">
                  {txs.map(t => {
                    const c = state.categories.find(x => x.id === t.categoryId);
                    return (
                      <li key={t.id} className="group flex items-center gap-3 px-4 py-3">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c?.color ?? "#94a3b8" }} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{t.note || c?.name || "ไม่ระบุ"}</div>
                          <div className="text-xs text-muted-foreground">{c?.name ?? "หมวดที่ถูกลบ"}</div>
                        </div>
                        <span className={`num text-sm font-semibold ${t.type === "income" ? "text-income" : "text-expense"}`}>
                          {t.type === "income" ? "+" : "−"}
                          {formatTHB(t.amount)}
                        </span>
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            aria-label="แก้ไข"
                            onClick={() => {
                              setEditing(t);
                              setDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-expense" aria-label="ลบ" onClick={() => setDeleting(t)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}
      </div>

      <TransactionDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} defaultType={typeFilter === "all" ? "expense" : typeFilter} />

      <AlertDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ลบรายการนี้?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && `${deleting.note || catName(deleting.categoryId)} จำนวน ${formatTHB(deleting.amount)} เมื่อ ${formatThaiShortDate(deleting.date)}`} — ลบแล้วกู้คืนไม่ได้
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleting) {
                  deleteTransaction(deleting.id);
                  toast.success("ลบรายการแล้ว");
                }
                setDeleting(null);
              }}
            >
              ลบ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
