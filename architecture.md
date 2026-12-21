# สถาปัตยกรรม

## ภาพรวม
- React 19 + Vite + Tailwind 4 (static build, `pnpm dev:static` พอร์ต 3000, เผยแพร่ `dist/public`)
- ไม่มีเซิร์ฟเวอร์/ฐานข้อมูล — state การเงินเก็บใน first-party cookie ผ่าน `cookieStorage.ts` โดย gzip แล้วแบ่งเป็น metadata และ data chunks (`fw_finwise-state-v1_meta`, `fw_finwise-state-v1_0`, …) พร้อม `SameSite=Lax`, `Path=/` และอายุ 1 ปี ผ่าน `FinanceProvider` (`client/src/lib/finance/FinanceProvider.tsx`)
- เส้นทาง (wouter): `/`, `/transactions`, `/reports`, `/categories`, `/options`, `/options/:id` — โหลดแบบ lazy

## ตรรกะโดเมน (`client/src/lib/finance/`)
- `types.ts` — Transaction, Category, DebtProfile, AppState
- `period.ts` — ช่วงเวลาวัน/สัปดาห์/เดือน/ปี (สัปดาห์เริ่มจันทร์), ช่วงก่อนหน้า, ป้ายชื่อภาษาไทย (พ.ศ.)
- `analytics.ts` — totals, txInRange, byCategory (+ เทียบช่วงก่อน), monthlyTrend, dailyInMonth, monthlyAverages, formatTHB
- `options.ts` — คำนิยามทางเลือก 7 แบบ (ผลตอบแทน/ผันผวน/สภาพคล่อง), futureValue (ทบต้นรายเดือน), evaluateOptions (คะแนน, กรณีแย่/ดี, หมายเหตุ), recommendedMix
- `store.ts` — ค่าเริ่มต้นหมวดหมู่, ข้อมูลตัวอย่าง (seeded random), normalize และ async load/save ไปยังคุกกี้ gzip; รองรับ migration จาก localStorage รุ่นเก่าครั้งเดียว
- `cookieStorage.ts` — first-party cookie storage แบบแบ่งชิ้น รองรับ gzip ผ่าน `CompressionStream`/`DecompressionStream` และ fallback Base64/LZW สำหรับความเข้ากันได้เดิม (การบีบอัดไม่ใช่การเข้ารหัส)
- เทสต์: `server/finance.logic.test.ts` (รันด้วย vitest)

## UI
- `components/AppShell.tsx` — sidebar เดสก์ท็อป + แถบล่างมือถือ + ไดอะล็อกบันทึกรายการ
- `components/finance/*` — Brand (โลโก้/ป้ายความเสี่ยง), PeriodNav, StatCard, TransactionDialog
- กราฟใช้ recharts ผ่าน `components/ui/chart.tsx`

## แนวทางดีไซน์: "สมุดบัญชีกระดาษสีเขียวหมึก" (Ledger notebook)
- **Design Movement**: Swiss-ledger / editorial print — ผสมสมุดบัญชีกระดาษกับงานพิมพ์นิตยสารการเงิน
- **Core Principles**: ตัวเลขต้องอ่านง่ายที่สุด (tabular-nums), ขอบตรง ไม่ตกแต่งเกิน, ลำดับชั้นชัดด้วยเส้นบาง, สีสื่อความหมาย (เขียว=เงินเข้า แดง=เงินออก ทอง=ข้อสังเกต)
- **Color Philosophy**: พื้นครีมกระดาษ (#F6F2E8) ให้ความรู้สึกอบอุ่นเป็นส่วนตัว, เขียวหมึกเข้ม (#0B5D4B) แทนความมั่นคง, แดงอิฐแทนรายจ่าย, ทองคำ (#C9822B) เป็นสีแบรนด์สำหรับ "จุดที่ควรสนใจ"
- **Layout Paradigm**: sidebar เข้มซ้าย + เนื้อหาแบบคอลัมน์อสมมาตร (3:2, 2:3) ไม่ใช่ตารางสมดุลตรงกลาง
- **Signature Elements**: แถบสีซ้ายการ์ด (tone bar), จุดกริดกระดาษพื้นหลัง, แถบช่วงผลลัพธ์ (case range bar) ที่แสดงกรณีแย่–ดี
- **Interaction Philosophy**: ทุกการเปลี่ยนช่วงเวลาเห็นผลทันที ไม่มี modal ซ้อน; การลบมีการยืนยันเสมอ
- **Animation**: ทรานซิชัน 150–200ms ในการเปลี่ยนสีปุ่ม/เงาการ์ดเท่านั้น ไม่มีแอนิเมชันตกแต่ง
- **Typography System**: Noto Serif Thai (หัวข้อ), IBM Plex Sans Thai (เนื้อหา), IBM Plex Mono (ตัวเลข/ป้าย stamp)
- **Brand Essence**: สมุดบัญชีส่วนตัวที่ไม่ได้แค่บันทึก แต่บอกว่าควรทำอะไรต่อและเสี่ยงแค่ไหน — ซื่อตรง มีวินัย เข้าใจง่าย
- **Brand Voice**: ตรงไปตรงมา ใช้ภาษาไทยธรรมชาติ เช่น "ทางเลือกไหนดีที่สุด?" / "อาจต่ำกว่าเงินที่ใส่ ฿157,778"
- **Wordmark & Logo**: สมุดบัญชีมีเส้นแบ่งสองเส้นพร้อมเหรียญทองเป็นจุด
- **Signature Brand Color**: เขียวหมึกสมุดบัญชี #0B5D4B
