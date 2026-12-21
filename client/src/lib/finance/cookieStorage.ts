/**
 * First-party cookie storage สำหรับข้อมูลการเงินของ Finwise
 *
 * Cookie ต่อหนึ่งตัวมีขนาดจำกัดประมาณ 4 KB จึงเข้ารหัสเป็น Base64
 * และแบ่งข้อมูลเป็นหลาย cookie โดยตั้งชื่อ metadata ไว้สำหรับอ่านกลับ
 * ข้อมูลใช้ SameSite=Lax และอยู่ตลอด 1 ปี (หรือจนผู้ใช้ล้างคุกกี้)
 */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const CHUNK_SIZE = 3600;
const COOKIE_PREFIX = "fw_";

function cookieName(key: string, suffix: string) {
  return `${COOKIE_PREFIX}${key}_${suffix}`;
}

function base64Encode(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64Decode(value: string): string {
  const binary = atob(value);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

/** LZW แบบตั้งต้นด้วย alphabet ของข้อความ ช่วยลด JSON ที่มี key ซ้ำจำนวนมาก */
function compress(value: string): string {
  const alphabet = Array.from(new Set(value.split("")));
  const dictionary = new Map(alphabet.map((char, index) => [char, index]));
  const codes: number[] = [];
  let nextCode = alphabet.length;
  let current = "";

  for (const char of value) {
    const combined = current + char;
    if (dictionary.has(combined)) {
      current = combined;
    } else {
      codes.push(dictionary.get(current) as number);
      dictionary.set(combined, nextCode++);
      current = char;
    }
  }
  if (current) codes.push(dictionary.get(current) as number);

  // โค้ด 16 บิตพอสำหรับข้อมูลการเงินปกติ; ถ้าเกินให้ fallback เป็นข้อความเดิม
  if (nextCode > 0xffff) return `raw:${base64Encode(value)}`;
  const bytes = new Uint8Array(codes.length * 2);
  const view = new DataView(bytes.buffer);
  codes.forEach((code, i) => view.setUint16(i * 2, code));
  return `lzw:${base64Encode(JSON.stringify({ alphabet, codes: bytesToBase64(bytes) }))}`;
}

function decompress(value: string): string {
  if (value.startsWith("raw:")) return base64Decode(value.slice(4));
  if (!value.startsWith("lzw:")) return value;

  const payload = JSON.parse(base64Decode(value.slice(4))) as { alphabet: string[]; codes: string };
  const bytes = base64ToBytes(payload.codes);
  const view = new DataView(bytes.buffer);
  const codes: number[] = [];
  for (let i = 0; i < bytes.length; i += 2) codes.push(view.getUint16(i));

  const dictionary = [...payload.alphabet];
  const first = dictionary[codes[0]];
  if (first === undefined) throw new Error("Invalid cookie compression payload");
  let previous = first;
  let output = first;
  for (let i = 1; i < codes.length; i += 1) {
    const code = codes[i];
    const entry = dictionary[code] ?? (code === dictionary.length ? previous + previous[0] : undefined);
    if (entry === undefined) throw new Error("Invalid cookie compression code");
    output += entry;
    dictionary.push(previous + entry[0]);
    previous = entry;
  }
  return output;
}

function readRaw(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const found = document.cookie.split(";").map(x => x.trim()).find(x => x.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

function writeRaw(name: string, value: string, maxAge = COOKIE_MAX_AGE) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

function removeRaw(name: string) {
  writeRaw(name, "", 0);
}

function countCookieChunks(key: string): number {
  const raw = readRaw(cookieName(key, "meta"));
  const count = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(count) && count > 0 ? count : 0;
}

function readEncodedCookie(key: string): string | null {
  const count = countCookieChunks(key);
  if (count === 0) return readRaw(cookieName(key, "single"));
  let encoded = "";
  for (let i = 0; i < count; i += 1) {
    const chunk = readRaw(cookieName(key, String(i)));
    if (!chunk) return null;
    encoded += chunk;
  }
  return encoded;
}

function writeEncodedCookie(key: string, encoded: string): boolean {
  const count = Math.max(1, Math.ceil(encoded.length / CHUNK_SIZE));
  const previousCount = countCookieChunks(key);
  for (let i = 0; i < count; i += 1) {
    writeRaw(cookieName(key, String(i)), encoded.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
  }
  writeRaw(cookieName(key, "meta"), String(count));
  removeRaw(cookieName(key, "single"));
  for (let i = count; i < previousCount; i += 1) removeRaw(cookieName(key, String(i)));
  return readEncodedCookie(key) === encoded;
}

async function gzipEncode(value: string): Promise<string> {
  if (typeof CompressionStream === "undefined") throw new Error("CompressionStream is unavailable");
  const stream = new CompressionStream("gzip");
  const writer = stream.writable.getWriter();
  const output = new Response(stream.readable).arrayBuffer();
  await writer.write(new TextEncoder().encode(value));
  await writer.close();
  const compressed = await output;
  return bytesToBase64(new Uint8Array(compressed));
}

async function gzipDecode(value: string): Promise<string> {
  if (typeof DecompressionStream === "undefined") throw new Error("DecompressionStream is unavailable");
  const stream = new DecompressionStream("gzip");
  const writer = stream.writable.getWriter();
  const output = new Response(stream.readable).arrayBuffer();
  await writer.write(base64ToBytes(value) as unknown as BufferSource);
  await writer.close();
  const decompressed = await output;
  return new TextDecoder().decode(new Uint8Array(decompressed));
}

/** อ่านค่าที่เก็บใน cookie แบบแบ่งชิ้น */
export function readCookieValue(key: string): string | null {
  try {
    const encoded = readEncodedCookie(key);
    if (!encoded || encoded.startsWith("gz:")) return null;
    return decompress(base64Decode(encoded));
  } catch {
    return null;
  }
}

/** อ่านข้อมูลคุกกี้ที่บีบอัดด้วย gzip สำหรับ state หลักของแอป */
export async function readCookieValueAsync(key: string): Promise<string | null> {
  try {
    const encoded = readEncodedCookie(key);
    if (!encoded) return null;
    if (encoded.startsWith("gz:")) return gzipDecode(encoded.slice(3));
    return decompress(base64Decode(encoded));
  } catch {
    return null;
  }
}

/** เขียนค่าใน cookie และตรวจสอบว่าคุกกี้อ่านกลับได้จริง */
export function writeCookieValue(key: string, value: string): boolean {
  if (typeof document === "undefined") return false;
  try {
    const encoded = base64Encode(compress(value));
    const verified = writeEncodedCookie(key, encoded) && readCookieValue(key) === value;
    if (!verified) {
      console.warn("[Finwise] ไม่สามารถบันทึกข้อมูลลงคุกกี้ได้ อาจเกินพื้นที่คุกกี้ของเบราว์เซอร์");
      return false;
    }
    return true;
  } catch (error) {
    console.warn("[Finwise] Cookie storage unavailable", error);
    return false;
  }
}

/** เขียน state หลักด้วย gzip เพื่อลดขนาดคุกกี้และ request header */
export async function writeCookieValueAsync(key: string, value: string): Promise<boolean> {
  if (typeof document === "undefined") return false;
  try {
    const encoded = `gz:${await gzipEncode(value)}`;
    const ok = writeEncodedCookie(key, encoded);
    if (!ok) console.warn("[Finwise] ไม่สามารถบันทึกข้อมูล gzip ลงคุกกี้ได้");
    return ok;
  } catch {
    // เบราว์เซอร์เก่าที่ไม่มี CompressionStream ยังใช้ตัวบีบอัดแบบ sync ได้
    return writeCookieValue(key, value);
  }
}

export function removeCookieValue(key: string) {
  const count = countCookieChunks(key);
  removeRaw(cookieName(key, "meta"));
  removeRaw(cookieName(key, "single"));
  for (let i = 0; i < count; i += 1) removeRaw(cookieName(key, String(i)));
}

export function hasCookieStorage(): boolean {
  return typeof document !== "undefined" && typeof document.cookie === "string";
}
