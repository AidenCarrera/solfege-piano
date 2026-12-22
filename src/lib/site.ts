import type { Metadata } from "next";

export const SITE_NAME = "Solfege Piano";

export const SITE_TITLE = "Solfege Piano | Free Online Piano";

export const SITE_DESCRIPTION =
  "Practice piano, solfege, ear training, and music theory online with an interactive keyboard, realistic samples, sustain, note labels, and audio effects.";

const FALLBACK_SITE_URL = "https://solfege.aidencarrera.com";

function normalizeSiteUrl(value: string): string {
  const url =
    value.startsWith("http://") || value.startsWith("https://")
      ? value
      : `https://${value}`;

  return url.replace(/\/$/, "");
}

// Server-only module, so the plain (non-NEXT_PUBLIC) variables are enough.
// An empty SITE_URL, as copied from .env.example, counts as unset.
export const SITE_URL = normalizeSiteUrl(
  process.env.SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    FALLBACK_SITE_URL,
);

// Next.js replaces a parent's openGraph object instead of merging into it, so
// every page that sets one has to spread these.
export const SITE_OPEN_GRAPH = {
  siteName: SITE_NAME,
  locale: "en_US",
  type: "website",
  images: [
    {
      url: "/og-image.png",
      width: 1200,
      height: 630,
      alt: "Solfege Piano: an interactive online piano for ear training",
    },
  ],
} satisfies Metadata["openGraph"];
