import type { Metadata } from "next";

// Configure this to the public HTTPS origin before indexing the site.
export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000");

export function absoluteUrl(path = "/"): string {
  return new URL(path, siteUrl).toString();
}

export function pageMetadata({ title, description, path, noindex = false, nofollow = false, absoluteTitle = false }: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  nofollow?: boolean;
  absoluteTitle?: boolean;
}): Metadata {
  const url = absoluteUrl(path);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    robots: { index: !noindex, follow: !nofollow },
    openGraph: { title, description, url, siteName: "DiagDoc", locale: "ru_RU", type: "website" },
    twitter: { card: "summary", title, description },
  };
}

export function dtcDescription(code: string, title: string, summary: string) {
  const prefix = title.toUpperCase().includes(code) ? title : `Ошибка ${code} — ${title}`;
  return `${prefix.replace(/[.?!]+$/, "")}. ${summary}`;
}

export function breadcrumbJsonLd(items: { label: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: absoluteUrl(item.href),
    })),
  };
}

export function articleJsonLd({ title, description, path, updatedAt, type = "Article" }: {
  title: string;
  description: string;
  path: string;
  updatedAt?: string;
  type?: "Article" | "TechArticle";
}) {
  return {
    "@context": "https://schema.org",
    "@type": type,
    headline: title,
    description,
    mainEntityOfPage: absoluteUrl(path),
    publisher: { "@type": "Organization", name: "DiagDoc" },
    ...(updatedAt ? { dateModified: updatedAt } : {}),
  };
}

/** Escape characters that could terminate a JSON-LD script element. */
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}


