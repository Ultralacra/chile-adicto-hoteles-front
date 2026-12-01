import { fetchInitialCmsJson } from "@/lib/cms-server";
import LugarClient from "./lugar-client";

export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

export default async function LugarPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const initialEntry = slug
    ? await fetchInitialCmsJson(`/api/posts/${encodeURIComponent(slug)}`)
    : null;

  return <LugarClient params={params} initialEntry={initialEntry} />;
}
