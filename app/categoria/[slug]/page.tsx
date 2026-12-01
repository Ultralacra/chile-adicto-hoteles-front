import { fetchInitialCmsJson } from "@/lib/cms-server";
import CategoriaClient from "./categoria-client";

export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

export default async function CategoriaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const rows = slug
    ? await fetchInitialCmsJson<unknown>(
        `/api/posts?categorySlug=${encodeURIComponent(slug)}`,
      )
    : null;

  return (
    <CategoriaClient
      params={params}
      initialRows={Array.isArray(rows) ? rows : null}
    />
  );
}
