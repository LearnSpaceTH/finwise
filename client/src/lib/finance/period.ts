import type { PeriodKind } from "./types";

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** อ่าน YYYY-MM-DD เป็นเวลาท้องถิ่น (ไม่ใช้ new Date(string) เพราะเป็น UTC) */
export function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** สัปดาห์เริ่มวันจันทร์ */
export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (r.getDay() + 6) % 7;
  r.setDate(r.getDate() - day);
  return r;
}

export interface DateRange {
  start: string;
  end: string;
}

/** ช่วงเวลาของ anchor ตามชนิดช่วง (รวมวันเริ่มและวันสิ้นสุด) */
export function periodRange(kind: PeriodKind, anchor: string): DateRange {
  const d = parseISODate(anchor);
  switch (kind) {
    case "day":
      return { start: toISODate(d), end: toISODate(d) };
    case "week": {
      const s = startOfWeek(d);
      const e = new Date(s);
      e.setDate(e.getDate() + 6);
      return { start: toISODate(s), end: toISODate(e) };
    }
    case "month": {
      const s = new Date(d.getFullYear(), d.getMonth(), 1);
      const e = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      return { start: toISODate(s), end: toISODate(e) };
    }
    case "year": {
      return {
        start: toISODate(new Date(d.getFullYear(), 0, 1)),
        end: toISODate(new Date(d.getFullYear(), 11, 31)),
      };
    }
  }
}

/** ช่วงเวลาก่อนหน้าที่มีความยาวเท่ากัน */
export function previousRange(r: DateRange): DateRange {
  const s = parseISODate(r.start);
  const e = parseISODate(r.end);
  const lenDays = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
  const prevEnd = new Date(s);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - (lenDays - 1));
  return { start: toISODate(prevStart), end: toISODate(prevEnd) };
}

export function shiftAnchor(kind: PeriodKind, anchor: string, step: number): string {
  const d = parseISODate(anchor);
  switch (kind) {
    case "day":
      d.setDate(d.getDate() + step);
      break;
    case "week":
      d.setDate(d.getDate() + 7 * step);
      break;
    case "month":
      d.setMonth(d.getMonth() + step);
      break;
    case "year":
      d.setFullYear(d.getFullYear() + step);
      break;
  }
  return toISODate(d);
}

export function inRange(date: string, r: DateRange): boolean {
  return date >= r.start && date <= r.end;
}

const MONTHS_TH = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

const WEEKDAYS_TH = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];

export function formatThaiDate(iso: string): string {
  const d = parseISODate(iso);
  return `${d.getDate()} ${MONTHS_TH[d.getMonth()]} ${d.getFullYear() + 543}`;
}

export function formatThaiShortDate(iso: string): string {
  const d = parseISODate(iso);
  return `${WEEKDAYS_TH[d.getDay()]} ${d.getDate()} ${MONTHS_TH[d.getMonth()]}`;
}

export function monthLabel(year: number, month: number): string {
  return `${MONTHS_TH[month]} ${String((year + 543) % 100).padStart(2, "0")}`;
}

/** ป้ายชื่อช่วงเวลา เช่น "ต.ค. 69" หรือ "12–18 ม.ค. 69" */
export function periodLabel(kind: PeriodKind, r: DateRange): string {
  const s = parseISODate(r.start);
  const e = parseISODate(r.end);
  const y = (e.getFullYear() + 543) % 100;
  switch (kind) {
    case "day":
      return `${formatThaiShortDate(r.start)} ${y}`;
    case "week":
      if (s.getMonth() === e.getMonth()) {
        return `${s.getDate()}–${e.getDate()} ${MONTHS_TH[e.getMonth()]} ${y}`;
      }
      return `${formatThaiShortDate(r.start)} – ${formatThaiShortDate(r.end)} ${y}`;
    case "month":
      return `${MONTHS_TH[s.getMonth()]} ${y}`;
    case "year":
      return `ปี ${e.getFullYear() + 543}`;
  }
}
