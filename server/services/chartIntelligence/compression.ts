/**
 * Web-Standard Native Gzip Snapshot Compression (`CompressionStream('gzip')`)
 *
 * Pure Web Standards (ZERO `node:*` imports; compatible with both Cloudflare Workers and Node 22+).
 * Compresses analytical JSON payloads before storing in Supabase `jsonb` columns and
 * transparently decompresses either `{ __codec: 'gzip_b64_v1', data: string }` envelopes
 * or legacy uncompressed JSON objects.
 */

export const GZIP_JSON_CODEC_VERSION = 'gzip_b64_v1' as const;

export interface CompressedJsonEnvelope {
  __codec: typeof GZIP_JSON_CODEC_VERSION;
  data: string;
}

export function isCompressedJsonEnvelope(value: unknown): value is CompressedJsonEnvelope {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return candidate.__codec === GZIP_JSON_CODEC_VERSION && typeof candidate.data === 'string';
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x4000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK_SIZE, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function gzipCompressBytes(input: Uint8Array): Promise<Uint8Array> {
  if (typeof CompressionStream !== 'function') {
    throw new Error('CompressionStream("gzip") is unavailable in this runtime.');
  }
  const cs = new CompressionStream('gzip');
  const readPromise = new Response(cs.readable).arrayBuffer();
  const writer = cs.writable.getWriter();
  const copy = new Uint8Array(input.byteLength);
  copy.set(input);
  await writer.write(copy);
  await writer.close();
  const compressed = await readPromise;
  return new Uint8Array(compressed);
}

async function gzipDecompressBytes(input: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream !== 'function') {
    throw new Error('DecompressionStream("gzip") is unavailable in this runtime.');
  }
  const ds = new DecompressionStream('gzip');
  const readPromise = new Response(ds.readable).arrayBuffer();
  const writer = ds.writable.getWriter();
  const copy = new Uint8Array(input.byteLength);
  copy.set(input);
  await writer.write(copy);
  await writer.close();
  const decompressed = await readPromise;
  return new Uint8Array(decompressed);
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export async function compressJsonForStorage(value: unknown): Promise<CompressedJsonEnvelope> {
  if (isCompressedJsonEnvelope(value)) {
    return value;
  }
  const jsonText = JSON.stringify(value ?? null);
  const utf8Bytes = textEncoder.encode(jsonText);
  const gzipped = await gzipCompressBytes(utf8Bytes);
  return {
    __codec: GZIP_JSON_CODEC_VERSION,
    data: uint8ArrayToBase64(gzipped),
  };
}

export async function decompressJsonFromStorage<T = unknown>(raw: unknown): Promise<T | null> {
  if (raw === null || raw === undefined) return null;
  if (!isCompressedJsonEnvelope(raw)) {
    return raw as T;
  }
  const gzippedBytes = base64ToUint8Array(raw.data);
  const plainBytes = await gzipDecompressBytes(gzippedBytes);
  const jsonText = textDecoder.decode(plainBytes);
  return JSON.parse(jsonText) as T;
}

export async function compressSliceMapForStorage(
  slices: Record<string, unknown>
): Promise<Record<string, CompressedJsonEnvelope>> {
  const compressed: Record<string, CompressedJsonEnvelope> = {};
  for (const [key, val] of Object.entries(slices)) {
    compressed[key] = await compressJsonForStorage(val);
  }
  return compressed;
}

export async function compressFrameSlicesMapForStorage(
  frameSlices: Record<string, Record<string, unknown>> | undefined | null
): Promise<Record<string, Record<string, CompressedJsonEnvelope>>> {
  if (!frameSlices || typeof frameSlices !== 'object') return {};
  const compressed: Record<string, Record<string, CompressedJsonEnvelope>> = {};
  for (const [frame, sliceMap] of Object.entries(frameSlices)) {
    compressed[frame] = await compressSliceMapForStorage(sliceMap ?? {});
  }
  return compressed;
}

export function utf8JsonByteLength(value: unknown): number {
  return textEncoder.encode(JSON.stringify(value ?? null)).byteLength;
}
