"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  buildCmsApiUrl,
  getEffectiveSiteId,
  normalizeCmsResponse,
} from "@/lib/cms-api";

type CachedBody = {
  body: string;
  status: number;
  statusText: string;
  headers: [string, string][];
};

type CacheEntry = CachedBody & { expiresAt: number };

const responseCache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<CachedBody>>();

// Votos y búsquedas no se cachean: deben reflejar el estado actual.
const TTL_RULES: Array<{ pattern: RegExp; ttl: number }> = [
  { pattern: /^\/cms-api\/(categories|communes)(\/|\?|$)/, ttl: 10 * 60 * 1000 },
  { pattern: /^\/cms-api\/(sliders|slider-images|slider-destinations|restaurant-slider-mobile|imagenes-slider)(\/|\?|$)/, ttl: 5 * 60 * 1000 },
  { pattern: /^\/cms-api\/agenda-cultural(\?|$)/, ttl: 5 * 60 * 1000 },
  { pattern: /^\/cms-api\/posts\/(search|validate)(\/|\?|$)/, ttl: 0 },
  { pattern: /^\/cms-api\/posts(\?|$)/, ttl: 2 * 60 * 1000 },
  { pattern: /^\/cms-api\/posts\/[^?]+(\?|$)/, ttl: 5 * 60 * 1000 },
];

function resolveTtl(url: string, options?: RequestInit): number {
  const method = String(options?.method || "GET").toUpperCase();
  if (method !== "GET") return 0;
  if (options?.cache === "no-store" || options?.cache === "reload") return 0;
  if (options?.body) return 0;
  for (const rule of TTL_RULES) {
    if (rule.pattern.test(url)) return rule.ttl;
  }
  return 0;
}

function toResponse(cached: CachedBody): Response {
  return new Response(cached.body, {
    status: cached.status,
    statusText: cached.statusText,
    headers: cached.headers,
  });
}

/**
 * Hook para realizar fetch al API desde el frontend con el parÃ¡metro previewSite.
 * Prioridad de sitio: ?previewSite= (URL) > NEXT_PUBLIC_SITE_ID (env) > chileadicto.
 * Si existe NEXT_PUBLIC_CMS_API_BASE_URL, las llamadas se enrutan al CMS remoto (https://<cms>/api/...).
 * Siempre adjunta previewSite=<site> a todas las requests.
 * Los GET de datos estables se guardan en memoria unos minutos y se deduplican.
 */
export function useSiteApi() {
  const searchParams = useSearchParams();
  const previewSiteFromUrl = searchParams?.get("previewSite");

  const effectiveSite = useMemo(
    () => getEffectiveSiteId(previewSiteFromUrl),
    [previewSiteFromUrl]
  );

  const fetchWithSite = useCallback(
    async (url: string, options?: RequestInit) => {
      const finalUrl = buildCmsApiUrl(url, previewSiteFromUrl);
      const ttl = resolveTtl(finalUrl, options);

      if (ttl <= 0) {
        const response = await fetch(finalUrl, options);
        return normalizeCmsResponse(response, finalUrl, effectiveSite);
      }

      const cached = responseCache.get(finalUrl);
      if (cached && Date.now() < cached.expiresAt) return toResponse(cached);

      let pending = inflight.get(finalUrl);
      if (!pending) {
        pending = (async () => {
          try {
            const raw = await fetch(finalUrl, options);
            const response = await normalizeCmsResponse(raw, finalUrl, effectiveSite);
            const snapshot: CachedBody = {
              body: await response.text(),
              status: response.status,
              statusText: response.statusText,
              headers: Array.from(response.headers.entries()),
            };
            if (response.ok) {
              responseCache.set(finalUrl, { ...snapshot, expiresAt: Date.now() + ttl });
            }
            return snapshot;
          } finally {
            inflight.delete(finalUrl);
          }
        })();
        inflight.set(finalUrl, pending);
      }

      return toResponse(await pending);
    },
    [previewSiteFromUrl, effectiveSite]
  );

  return { fetchWithSite, previewSite: effectiveSite };
}
