import { TransactionDialog } from "@/components/finance/TransactionDialog";
import { Wordmark } from "@/components/finance/Brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeftRight, ChartPie, Compass, LayoutDashboard, Plus, Tags } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";

const NAV = [
  { href: "/", label: "ภาพรวม", icon: LayoutDashboard },
  { href: "/transactions", label: "รายการ", icon: ArrowLeftRight },
  { href: "/reports", label: "สรุปหมวด", icon: ChartPie },
  { href: "/categories", label: "หมวดหมู่", icon: Tags },
  { href: "/options", label: "ทางเลือก", icon: Compass },
];

function isActive(location: string, href: string) {
  if (href === "/") return location === "/";
  return location === href || location.startsWith(`${href}/`);
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen md:flex">
      {/* Sidebar desktop */}
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-[var(--sidebar)] px-4 py-6 md:flex">
        <Link href="/" className="mb-8 block px-2">
          <Wordmark inverted />
        </Link>
        <nav className="flex-1 space-y-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(location, href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-[var(--sidebar-accent)] font-semibold text-[var(--sidebar-accent-foreground)] shadow-[inset_3px_0_0_var(--gold)]"
                    : "text-[var(--sidebar-foreground)]/75 hover:bg-[var(--sidebar-accent)]/60 hover:text-[var(--sidebar-foreground)]",
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <Button onClick={() => setOpen(true)} className="mt-6 w-full bg-[var(--gold)] text-[#1b1408] hover:bg-[var(--gold)]/90">
          <Plus className="h-4 w-4" /> บันทึกรายการ
        </Button>
        <p className="mt-6 px-1 text-[11px] leading-relaxed text-[var(--sidebar-foreground)]/50">
          ข้อมูลเก็บในเบราว์เซอร์ของคุณเท่านั้น ควรส่งออกสำรองข้อมูลเป็นระยะ
        </p>
      </aside>

      {/* Header มือถือ */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur md:hidden">
        <Wordmark />
        <Button size="sm" onClick={() => setOpen(true)} className="bg-[var(--gold)] text-[#1b1408] hover:bg-[var(--gold)]/90">
          <Plus className="h-4 w-4" /> บันทึก
        </Button>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-5 md:px-8 md:py-10 md:pb-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      {/* แถบเมนูล่างมือถือ */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(location, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-[11px]",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className={cn("h-5 w-5", active && "text-primary")} />
              {label}
            </Link>
          );
        })}
      </nav>

      <TransactionDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
