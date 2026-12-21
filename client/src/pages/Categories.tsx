import { PageHeader } from "@/components/finance/Brand";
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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatTHB } from "@/lib/finance/analytics";
import { useFinance } from "@/lib/finance/store";
import type { Category, TxType } from "@/lib/finance/types";
import { cn } from "@/lib/utils";
import { Database, Download, Pencil, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const PALETTE = ["#0e9f6e", "#22c55e", "#84cc16", "#10b981", "#4ade80", "#e11d48", "#f97316", "#f59e0b", "#06b6d4", "#0ea5e9", "#8b5cf6", "#ec4899", "#d946ef", "#a855f7", "#64748b", "#94a3b8", "#0b5d4b", "#c9822b"];

export default function Categories() {
  const { state, addCategory, updateCategory, deleteCategory, setDebt, loadSample, clearAll, importState } = useFinance();
  const [editing, setEditing] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<TxType>("expense");
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [moveTo, setMoveTo] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmSample, setConfirmSample] = useState(false);
  const [debtBalance, setDebtBalance] = useState(String(state.debt.balance));
  const [debtRate, setDebtRate] = useState(String((state.debt.annualRate * 100).toFixed(1)));
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDebtBalance(String(state.debt.balance));
    setDebtRate(String((state.debt.annualRate * 100).toFixed(1)));
  }, [state.debt]);

  const countOf = (id: string) => state.transactions.filter(t => t.categoryId === id).length;

  const openEditor = (c: Category | null, t: TxType = "expense") => {
    setEditing(c);
    setType(c?.type ?? t);
    setOpen(true);
  };

  const save = (data: Omit<Category, "id">) => {
    if (!data.name.trim()) {
      toast.error("กรุณากรอกชื่อหมวดหมู่");
      return;
    }
    if (editing) updateCategory(editing.id, { ...data, name: data.name.trim() });
    else addCategory({ ...data, name: data.name.trim() });
    toast.success("บันทึกหมวดหมู่แล้ว");
    setOpen(false);
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `finwise-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("ส่งออกสำรองข้อมูลแล้ว");
  };

  const onImport = async (file: File) => {
    try {
      const text = await file.text();
      importState(text);
      toast.success("นำเข้าข้อมูลสำเร็จ");
    } catch {
      toast.error("ไฟล์ไม่ถูกต้อง");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div>
      <PageHeader
        eyebrow="ตั้งค่า"
        title="หมวดหมู่และข้อมูล"
        description="จัดหมวดหมู่รายรับรายจ่ายกำหนดเอง ระบุหมวดรายจ่ายที่จำเป็น และสำรองข้อมูลของคุณ"
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {(["expense", "income"] as const).map(t => (
          <section key={t} className="paper-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{t === "expense" ? "หมวดรายจ่าย" : "หมวดรายรับ"}</h2>
              <Button size="sm" variant="outline" onClick={() => openEditor(null, t)}>
                <Plus className="h-4 w-4" /> เพิ่ม
              </Button>
            </div>
            <ul className="divide-y divide-border">
              {state.categories
                .filter(c => c.type === t)
                .map(c => (
                  <li key={c.id} className="flex items-center gap-3 py-2.5">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: c.color }} />
                    <span className="min-w-0 flex-1 truncate text-sm">{c.name}</span>
                    {c.essential && <span className="rounded border border-border px-1.5 text-[10px] text-muted-foreground">จำเป็น</span>}
                    <span className="num text-xs text-muted-foreground">{countOf(c.id)}</span>
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="แก้ไข" onClick={() => openEditor(c)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-expense" aria-label="ลบ" onClick={() => setDeleting(c)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              {t === "expense" ? "ตัวเลขด้านขวาคือจำนวนรายการที่อยู่ในหมวดนี้ หมวด \"จำเป็น\" ใช้คำนวณเงินสำรองฉุกเฉิน" : "ตัวเลขด้านขวาคือจำนวนรายการที่อยู่ในหมวดนี้"}
            </p>
          </section>
        ))}
      </div>

      <section className="paper-card mt-5 p-5">
        <h2 className="text-lg font-semibold">หนี้สินที่ต้องชำระ (ใช้ในหน้าการวิเคราะห์ทางเลือก)</h2>
        <p className="mt-1 text-sm text-muted-foreground">ถ้ามีหนี้ดอกเบี้ยสูง ระบบจะคำนวณว่าการชำระหนี้ก่อนคุ้มกว่าการลงทุนหรือไม่</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>ยอดหนี้คงเหลือ (บาท)</Label>
            <Input inputMode="decimal" className="num" value={debtBalance} onChange={e => setDebtBalance(e.target.value.replace(/[^0-9.]/g, ""))} />
          </div>
          <div className="space-y-1.5">
            <Label>ดอกเบี้ยต่อปี (%)</Label>
            <Input inputMode="decimal" className="num" value={debtRate} onChange={e => setDebtRate(e.target.value.replace(/[^0-9.]/g, ""))} />
          </div>
          <div className="flex items-end">
            <Button
              onClick={() => {
                setDebt(Math.max(0, Number(debtBalance) || 0), Math.max(0, Number(debtRate) || 0) / 100);
                toast.success("บันทึกข้อมูลหนี้แล้ว");
              }}
            >
              บันทึกข้อมูลหนี้
            </Button>
          </div>
        </div>
      </section>

      <section className="paper-card mt-5 p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Database className="h-5 w-5 text-primary" /> ข้อมูลของคุณ
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          ข้อมูลการเงินเก็บในคุกกี้ของเบราว์เซอร์เครื่องนี้เท่านั้น ({state.transactions.length} รายการ · {state.categories.length} หมวดหมู่) การล้างคุกกี้หรือข้อมูลเว็บไซต์จะทำให้ข้อมูลหาย แนะนำให้สำรองไฟล์ไว้เป็นระยะ คุกกี้นี้ไม่ใช่การเข้ารหัส จึงไม่ควรเก็บข้อมูลลับ
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportJSON}>
            <Download className="h-4 w-4" /> ส่งออกไฟล์สำรอง (JSON)
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> นำเข้าไฟล์สำรอง
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={e => e.target.files?.[0] && onImport(e.target.files[0])} />
          <Button variant="outline" onClick={() => setConfirmSample(true)}>
            <RotateCcw className="h-4 w-4" /> โหลดข้อมูลตัวอย่าง
          </Button>
          <Button variant="outline" className="text-expense" onClick={() => setConfirmClear(true)}>
            <Trash2 className="h-4 w-4" /> ลบรายการทั้งหมด
          </Button>
        </div>
      </section>

      <CategoryEditor open={open} onOpenChange={setOpen} editing={editing} type={type} onSave={save} />

      {/* ลบหมวดหมู่ */}
      <AlertDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ลบหมวด "{deleting?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && countOf(deleting.id) > 0
                ? `หมวดนี้มี ${countOf(deleting.id)} รายการ ให้เลือกหมวดที่จะย้ายรายการไปแทน`
                : "หมวดนี้ยังไม่มีรายการ ลบได้ทันที"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleting && countOf(deleting.id) > 0 && (
            <select className="h-9 rounded-md border border-input bg-card px-3 text-sm" value={moveTo} onChange={e => setMoveTo(e.target.value)}>
              <option value="">— เลือกหมวดที่จะย้ายไป —</option>
              {state.categories
                .filter(c => c.type === deleting.type && c.id !== deleting.id)
                .map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={e => {
                if (!deleting) return;
                const n = countOf(deleting.id);
                if (n > 0 && !moveTo) {
                  e.preventDefault();
                  toast.error("กรุณาเลือกหมวดที่จะย้ายรายการไป");
                  return;
                }
                deleteCategory(deleting.id, moveTo || "");
                toast.success("ลบหมวดหมู่แล้ว");
                setDeleting(null);
                setMoveTo("");
              }}
            >
              ลบ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ลบรายการทั้งหมด?</AlertDialogTitle>
            <AlertDialogDescription>รายการ {formatTHB(state.transactions.reduce((a, t) => a + t.amount, 0))} จำนวน {state.transactions.length} รายการจะหายไป หมวดหมู่ยังคงอยู่</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                clearAll();
                toast.success("ลบรายการทั้งหมดแล้ว");
              }}
            >
              ลบทั้งหมด
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmSample} onOpenChange={setConfirmSample}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>โหลดข้อมูลตัวอย่าง?</AlertDialogTitle>
            <AlertDialogDescription>ข้อมูลปัจจุบันจะถูกแทนที่ด้วยข้อมูลตัวอย่าง 5 เดือน (รายการ หมวดหมู่ และข้อมูลหนี้) แนะนำให้ส่งออกไฟล์สำรองไว้ก่อน</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                loadSample();
                toast.success("โหลดข้อมูลตัวอย่างแล้ว");
              }}
            >
              โหลดตัวอย่าง
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CategoryEditor({
  open,
  onOpenChange,
  editing,
  type: initialType,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Category | null;
  type: TxType;
  onSave: (c: Omit<Category, "id">) => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<TxType>("expense");
  const [color, setColor] = useState(PALETTE[0]);
  const [essential, setEssential] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setType(editing?.type ?? initialType);
    setColor(editing?.color ?? PALETTE[Math.floor(Math.random() * PALETTE.length)]);
    setEssential(editing?.essential ?? false);
  }, [open, editing, initialType]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "แก้ไขหมวดหมู่" : "เพิ่มหมวดหมู่"}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={e => {
            e.preventDefault();
            onSave({ name, type, color, essential: type === "expense" ? essential : undefined });
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">ชื่อหมวดหมู่</Label>
            <Input id="cat-name" value={name} onChange={e => setName(e.target.value)} placeholder="เช่น ค่าคลอดบุตร, ขายออนไลน์" autoFocus />
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-secondary p-1">
            {(["expense", "income"] as TxType[]).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={cn("rounded py-1.5 text-sm", type === t ? "bg-card font-medium shadow-sm" : "text-muted-foreground")}
              >
                {t === "expense" ? "รายจ่าย" : "รายรับ"}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label>สี</Label>
            <div className="flex flex-wrap gap-2">
              {PALETTE.map(c => (
                <button
                  key={c}
                  type="button"
                  aria-label={`สี ${c}`}
                  onClick={() => setColor(c)}
                  className={cn("h-7 w-7 rounded-full transition-transform", color === c ? "ring-2 ring-foreground ring-offset-2" : "hover:scale-110")}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          {type === "expense" && (
            <label className="flex items-center justify-between rounded-md border border-border px-3 py-2.5 text-sm">
              <span>
                เป็นรายจ่ายจำเป็น
                <span className="block text-xs text-muted-foreground">เช่น ค่าบ้าน อาหาร เดินทาง ใช้คำนวณเงินสำรอง</span>
              </span>
              <Switch checked={essential} onCheckedChange={setEssential} />
            </label>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              ยกเลิก
            </Button>
            <Button type="submit">บันทึก</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
