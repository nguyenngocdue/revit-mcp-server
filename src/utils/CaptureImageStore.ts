import { randomBytes } from "crypto";

export type StoredCapture = {
  buffer: Buffer;
  mimeType: string;
  createdAt: number;
  width?: number;
  height?: number;
};

const TTL_MS = 30 * 60 * 1000;
const MAX_ENTRIES = 40;
const store = new Map<string, StoredCapture>();

function prune() {
  const now = Date.now();
  for (const [id, item] of store) {
    if (now - item.createdAt > TTL_MS) store.delete(id);
  }
  while (store.size > MAX_ENTRIES) {
    const oldest = [...store.entries()].sort((a, b) => a[1].createdAt - b[1].createdAt)[0];
    if (!oldest) break;
    store.delete(oldest[0]);
  }
}

export function storeCaptureImage(opts: {
  base64: string;
  mimeType?: string;
  width?: number;
  height?: number;
}): { id: string; mimeType: string } {
  const raw = opts.base64.startsWith("data:")
    ? opts.base64.slice(opts.base64.indexOf(",") + 1)
    : opts.base64;
  const buffer = Buffer.from(raw, "base64");
  if (buffer.length < 32) throw new Error("image too small");
  if (buffer.length > 12 * 1024 * 1024) throw new Error("image too large");

  prune();
  const id = randomBytes(12).toString("hex");
  const mimeType = opts.mimeType || "image/png";
  store.set(id, {
    buffer,
    mimeType,
    createdAt: Date.now(),
    width: opts.width,
    height: opts.height,
  });
  return { id, mimeType };
}

export function getCaptureImage(id: string): StoredCapture | undefined {
  prune();
  const item = store.get(id);
  if (!item) return undefined;
  if (Date.now() - item.createdAt > TTL_MS) {
    store.delete(id);
    return undefined;
  }
  return item;
}

export function publicCaptureUrl(id: string, mimeType: string): string {
  const base = (process.env.PUBLIC_BASE_URL || "https://revit-mcp.deepbim.app").replace(/\/$/, "");
  const ext = mimeType.includes("jpeg") || mimeType.includes("jpg") ? "jpg" : "png";
  return `${base}/i/${id}.${ext}`;
}
