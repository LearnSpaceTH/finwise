import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFinance } from "@/lib/finance/store";
import { toISODate } from "@/lib/finance/period";
import type { Transaction, TxType } from "@/lib/finance/types";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function TransactionDialog({
  open,
  onOpenChange,
  editing,
  defaultType = "expense",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing?: Transaction | null;
  defaultType?: TxType;
}) {
  const { state, addTransaction, updateTransaction } = useFinance();
  const [type, setType] = useState<TxType>(defaultType);
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(toISODate(new Date()));
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setCategoryId(editing.categoryId);
      setDate(editing.date);
      setNote(editing.note ?? "");
    } else {
      setType(defaultType);
      setAmount("");
      const first = state.categories.find(c => c.type === defaultType);
      setCategoryId(first?.id ?? "");
      setDate(toISODate(new Date()));
      setNote("");
    }
  }, [open, editing, defaultType, state.categories]);

  const categories = state.categories.filter(c => c.type === type);
  const effectiveCategory = categories.some(c => c.id === categoryId) ? categoryId : categories[0]?.id ?? "";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount.replace(/,/g, ""));
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("กรุณากรอกจำนวนเงินที่มากกว่า 0");
      return;
    }
    if (!effectiveCategory) {
      toast.error("ยังไม่มีหมวดหมู่ กรุณาเพิ่มหมวดหมู่ก่อน");
      return;
    }
    if (!date) {
      toast.error("กรุณาระบุวันที่");
      return;
    }
    const payload = { type, amount: Math.round(value * 100) / 100, categoryId: effectiveCategory, date, note: note.trim() || undefined };
    if (editing) {
      updateTransaction(editing.id, payload);
      toast.success("บันทึกการแก้ไขแล้ว");
    } else {
      addTransaction(payload);
      toast.success(type === "income" ? "บันทึกรายรับแล้ว" : "บันทึกรายจ่ายแล้ว");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{editing ? "แก้ไขรายการ" : "บันทึกรายการใหม่"}</DialogTitle>
            <DialogDescription>ข้อมูลถูกเก็บไว้ในเบราว์เซอร์เครื่องนี้</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-secondary p-1">
            {(["expense", "income"] as TxType[]).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={cn(
                  "rounded py-1.5 text-sm font-medium transition-colors",
                  type === t
                    ? t === "income"
                      ? "bg-income text-white"
                      : "bg-expense text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t === "income" ? "รายรับ" : "รายจ่าย"}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tx-amount">จำนวนเงิน (บาท)</Label>
              <Input
                id="tx-amount"
                inputMode="decimal"
                className="num text-lg"
                placeholder="0"
                value={amount}
                onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>หมวดหมู่</Label>
              <Select value={effectiveCategory} onValueChange={setCategoryId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="เลือกหมวดหมู่" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tx-date">วันที่</Label>
                <Input id="tx-date" type="date" value={date} onChange={e => setDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tx-note">หมายเหตุ</Label>
                <Input id="tx-note" placeholder="ไม่บังคับ" value={note} onChange={e => setNote(e.target.value)} />
              </div>
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              ยกเลิก
            </Button>
            <Button type="submit">{editing ? "บันทึกการแก้ไข" : "บันทึกรายการ"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
