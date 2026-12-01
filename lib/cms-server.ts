import { getEffectiveSiteId, normalizeCmsResponse } from "@/lib/cms-api";

export const INITIAL_DATA_REVALIDATE_SECONDS = 60;
const INITIAL_DATA_TIMEOUT_MS = 4000;

/**
 * Carga en el servidor el mismo JSON que el navegador obtendría vía /cms-api,
 * para que la página llegue con datos y se ahorre el primer fetch del cliente.
 * Nunca lanza: ante cualquier problema devuelve null y el cliente carga como siempre.
 */
export async function fetchInitialCmsJson<T = unknown>(
  apiPath: string,
): Promise<T | null> {
  try {
    const base = String(process.env.NEXT_PUBLIC_CMS_API_BASE_URL || "")
      .trim()
      .replace(/\/+$/, "");
    if (!base) return null;

    const siteId = getEffectiveSiteId();
    const target = new URL(apiPath, `${base}/`);
    target.searchParams.set("previewSite", siteId);

    const upstream = await fetch(target.toString(), {
      next: { revalidate: INITIAL_DATA_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(INITIAL_DATA_TIMEOUT_MS),
    });
    if (!upstream.ok) return null;

    const localUrl = `${target.pathname.replace(/^\/api/, "/cms-api")}${target.search}`;
    const normalized = await normalizeCmsResponse(upstream, localUrl, siteId);
    if (!normalized.ok) return null;
    return (await normalized.json()) as T;
  } catch {
    return null;
  }
}
