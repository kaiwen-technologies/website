import type { APIContext } from "astro";
import type { Locale } from "../../config/site.ts";
import { renderSocialImage } from "../../lib/og.ts";
import { getRoutes } from "../../lib/routes.ts";

interface Props {
  title: string;
  subtitle?: string;
  tone?: string;
}

export async function getStaticPaths() {
  return (await getRoutes()).flatMap((route) =>
    route.locales.map((locale: Locale) => ({
      params: { image: `${locale}/${route.image}` },
      props: { title: route.title[locale]!, subtitle: route.subtitle, tone: route.tone } satisfies Props,
    })),
  );
}

export const GET = async ({ props }: APIContext<Props>) => new Response(await renderSocialImage(props), { headers: { "content-type": "image/png" } });
