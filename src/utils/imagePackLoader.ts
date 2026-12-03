export interface ImageManifest {
  packs: string[];
  files: Record<string, number[]>;
}

const CACHE_NAME = 'neet-image-packs-v1';

let manifestPromise: Promise<ImageManifest> | null = null;
const packBufferCache = new Map<string, ArrayBuffer>();
const packInflight = new Map<string, Promise<ArrayBuffer>>();
const objectUrlCache = new Map<string, string>();
const urlInflight = new Map<string, Promise<string>>();

export async function getImageManifest(): Promise<ImageManifest> {
  if (!manifestPromise) {
    manifestPromise = import('../data/imageManifest.json').then(
      (mod) => (mod.default ?? mod) as ImageManifest
    );
  }
  return manifestPromise;
}

async function fetchPackArrayBuffer(packName: string): Promise<ArrayBuffer> {
  const cachedMem = packBufferCache.get(packName);
  if (cachedMem) return cachedMem;

  const existing = packInflight.get(packName);
  if (existing) return existing;

  const promise = (async () => {
    const packUrl = `/image-packs/${packName}`;

    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const cache = await caches.open(CACHE_NAME);
        const cachedResp = await cache.match(packUrl);
        if (cachedResp && cachedResp.ok) {
          const buf = await cachedResp.arrayBuffer();
          packBufferCache.set(packName, buf);
          return buf;
        }
        const networkResp = await fetch(packUrl);
        if (!networkResp.ok) {
          throw new Error(`Failed to load image pack ${packName} (${networkResp.status})`);
        }
        await cache.put(packUrl, networkResp.clone());
        const buf = await networkResp.arrayBuffer();
        packBufferCache.set(packName, buf);
        return buf;
      } catch (err) {
        // Fall through to direct fetch if Cache API throws (e.g. private mode quota)
        if (err instanceof Error && err.message.startsWith('Failed to load image pack')) {
          throw err;
        }
      }
    }

    const resp = await fetch(packUrl);
    if (!resp.ok) {
      throw new Error(`Failed to load image pack ${packName} (${resp.status})`);
    }
    const buf = await resp.arrayBuffer();
    packBufferCache.set(packName, buf);
    return buf;
  })().finally(() => {
    packInflight.delete(packName);
  });

  packInflight.set(packName, promise);
  return promise;
}

export async function resolvePackImageUrl(logicalUrl: string): Promise<string> {
  const cachedUrl = objectUrlCache.get(logicalUrl);
  if (cachedUrl) return cachedUrl;

  const inflight = urlInflight.get(logicalUrl);
  if (inflight) return inflight;

  const promise = (async () => {
    const manifest = await getImageManifest();
    const entry = manifest.files[logicalUrl];
    if (!entry) {
      return logicalUrl;
    }
    const [packIdx, offset, length] = entry;
    const packName = manifest.packs[packIdx];
    if (!packName) {
      throw new Error(`Missing pack index ${packIdx} for ${logicalUrl}`);
    }

    const packBuf = await fetchPackArrayBuffer(packName);
    const slice = packBuf.slice(offset, offset + length);
    const blob = new Blob([slice], { type: 'image/webp' });
    const objectUrl = URL.createObjectURL(blob);
    objectUrlCache.set(logicalUrl, objectUrl);
    return objectUrl;
  })().finally(() => {
    urlInflight.delete(logicalUrl);
  });

  urlInflight.set(logicalUrl, promise);
  return promise;
}

export async function precacheAllImagePacks(
  onProgress?: (done: number, total: number) => void
): Promise<{ totalPacks: number; totalImages: number }> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    throw new Error('Browser Cache API is unavailable.');
  }
  const manifest = await getImageManifest();
  const packs = manifest.packs;
  const total = packs.length;
  onProgress?.(0, total);

  const cache = await caches.open(CACHE_NAME);
  const CONCURRENCY = 3;
  let done = 0;
  let cursor = 0;

  async function worker() {
    while (cursor < packs.length) {
      const packName = packs[cursor++];
      const packUrl = `/image-packs/${packName}`;
      const match = await cache.match(packUrl);
      if (!match) {
        const resp = await fetch(packUrl);
        if (!resp.ok) {
          throw new Error(`Failed to fetch ${packName} (${resp.status})`);
        }
        await cache.put(packUrl, resp);
      }
      done++;
      onProgress?.(done, total);
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, () => worker()));

  return {
    totalPacks: total,
    totalImages: Object.keys(manifest.files).length,
  };
}
