import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  return new Response([
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "",
    "Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid /",
    "",
    `Sitemap: ${absoluteUrl("/sitemap.xml")}`,
    "",
  ].join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
