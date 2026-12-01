import { getEffectiveSiteId, normalizeCmsResponse } from "@/lib/cms-api";

function getCmsBaseUrl() {
  const raw = process.env.NEXT_PUBLIC_CMS_API_BASE_URL;
  const trimmed = String(raw || "").trim();
  if (!trimmed) {
    throw new Error("Falta NEXT_PUBLIC_CMS_API_BASE_URL");
  }
  return trimmed.replace(/\/+$/, "");
}

const PUBLIC_CACHE_CONTROL =
  "public, max-age=0, s-maxage=60, stale-while-revalidate=300";

// Votos y media dependen del usuario o cambian al instante: nunca se cachean.
const CACHEABLE_PATH =
  /^(posts(?!\/validate)(\/.*)?|categories|communes(\/.*)?|sliders(\/.*)?|slider-images|slider-destinations|restaurant-slider-mobile|imagenes-slider\/manifest|agenda-cultural)$/;

function withPublicCache(req: Request, path: string, response: Response) {
  if (req.method.toUpperCase() !== "GET" || response.status !== 200) return response;
  if (req.headers.has("authorization")) return response;
  const incoming = new URL(req.url);
  if (incoming.searchParams.has("adminSite") || incoming.searchParams.has("nocache")) {
    return response;
  }
  if (!CACHEABLE_PATH.test(path)) return response;
  response.headers.set("Cache-Control", PUBLIC_CACHE_CONTROL);
  return response;
}

async function proxyRequest(
  req: Request,
  ctx: { params: Promise<{ path?: string[] }> }
) {
  try {
    const { path = [] } = await ctx.params;
    const incoming = new URL(req.url);
    const base = getCmsBaseUrl();
    const target = new URL(`/api/${path.join("/")}`, base);

    incoming.searchParams.forEach((value, key) => {
      target.searchParams.set(key, value);
    });

    const method = req.method.toUpperCase();
    const shouldSendBody = method !== "GET" && method !== "HEAD";

    const forwardedHeaders = new Headers(req.headers);
    forwardedHeaders.delete("host");
    forwardedHeaders.delete("connection");
    forwardedHeaders.delete("content-length");
    forwardedHeaders.delete("accept-encoding");

    const upstream = await fetch(target.toString(), {
      method,
      headers: forwardedHeaders,
      body: shouldSendBody ? await req.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "follow",
    });

    const previewSite = incoming.searchParams.get("previewSite") || undefined;
    const siteId = getEffectiveSiteId(previewSite);
    const localUrl = `/cms-api/${path.join("/")}${incoming.search}`;

    const response = await normalizeCmsResponse(upstream, localUrl, siteId);
    return withPublicCache(req, path.join("/"), response);
  } catch (err: any) {
    return Response.json(
      { error: "proxy_error", message: String(err?.message || err) },
      { status: 500 }
    );
  }
}

export async function GET(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyRequest(req, ctx);
}

export async function POST(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyRequest(req, ctx);
}

export async function PUT(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyRequest(req, ctx);
}

export async function PATCH(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyRequest(req, ctx);
}

export async function DELETE(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyRequest(req, ctx);
}

export async function OPTIONS(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyRequest(req, ctx);
}
