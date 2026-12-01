/**
 * Normaliza URLs de imagen.
 * next/image está en modo unoptimized: las imágenes se sirven tal cual.
 */
export function getStorageImageUrl(
  url: string | null | undefined,
  width?: number,
): string {
  if (!url) return "/placeholder.svg";
  void width;
  return url;
}

const PUBLIC_STORAGE_PATH = "/storage/v1/object/public/";
export const CARD_IMAGE_WIDTHS = [480, 800, 1200];

function supabaseHost(): string | null {
  try {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return base ? new URL(base).hostname : null;
  } catch {
    return null;
  }
}

// /api/media/resize solo acepta imágenes del Storage público de Supabase.
function isResizableStorageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = supabaseHost();
    const isSupabase =
      parsed.hostname === "xtctddbjwmmeirjltatm.supabase.co" ||
      (host !== null && parsed.hostname === host);
    return isSupabase && parsed.pathname.startsWith(PUBLIC_STORAGE_PATH);
  } catch {
    return false;
  }
}

/** URL de una versión reducida (WebP) servida y cacheada por el CDN, o null si no aplica. */
export function getResizedImageUrl(
  url: string | null | undefined,
  width: number,
): string | null {
  const trimmed = String(url || "").trim();
  if (!trimmed || !isResizableStorageUrl(trimmed)) return null;
  return `/api/media/resize?url=${encodeURIComponent(trimmed)}&w=${width}&q=75`;
}

export function getResizedImageSrcSet(
  url: string | null | undefined,
  widths: number[] = CARD_IMAGE_WIDTHS,
): string | undefined {
  const entries = widths
    .map((width) => {
      const resized = getResizedImageUrl(url, width);
      return resized ? `${resized} ${width}w` : null;
    })
    .filter(Boolean);
  return entries.length > 0 ? entries.join(", ") : undefined;
}
