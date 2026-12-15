import {
  THEME_STORAGE_KEY,
  themeScript,
  ToastProvider,
  useTheme,
} from "@irshadnazree/just-things-ui";
import {
  createRootRoute,
  HeadContent,
  Scripts,
  useRouter,
} from "@tanstack/react-router";
import { useEffect } from "react";

import { installAgentApi } from "@/agent/agent-api";
import Footer from "@/shared/components/footer";
import Navbar from "@/shared/components/navbar";

import appCss from "../styles.css?url";

const SITE_URL = "https://finance.ruxera.com";
const SITE_NAME = "just invoicing things";
const SITE_TITLE = "Just an Invoicing Generator";
const SITE_DESCRIPTION =
  "Create quotations and invoices and print them to PDF. Everything is saved only in your browser.";
const OG_IMAGE = `${SITE_URL}/og-image.png`;
const OG_IMAGE_ALT =
  "just invoicing things: quotations and invoices, printed to PDF, saved only in your browser";

const THEME_COLORS = { light: "#edece7", dark: "#0c0d0f" } as const;

// WARNING: Before just-things-ui the choice lived in a cookie; carry it over once, before themeScript reads it.
const legacyThemeScript = `(function(){try{if(localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}))return;var m=document.cookie.match(/(?:^|; )_preferred-theme=(light|dark)(?:;|$)/);if(m)localStorage.setItem(${JSON.stringify(THEME_STORAGE_KEY)},m[1]);document.cookie="_preferred-theme=; Max-Age=0; path=/"}catch(e){}})()`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        // oxlint-disable-next-line unicorn/text-encoding-identifier-case -- HTML requires the "utf-8" label
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        name: "theme-color",
        content: THEME_COLORS.light,
        media: "(prefers-color-scheme: light)",
      },
      {
        name: "theme-color",
        content: THEME_COLORS.dark,
        media: "(prefers-color-scheme: dark)",
      },
      { title: SITE_TITLE },
      { name: "description", content: SITE_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "en_US" },
      { property: "og:url", content: `${SITE_URL}/` },
      { property: "og:title", content: SITE_TITLE },
      { property: "og:description", content: SITE_DESCRIPTION },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: OG_IMAGE_ALT },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SITE_TITLE },
      { name: "twitter:description", content: SITE_DESCRIPTION },
      { name: "twitter:image", content: OG_IMAGE },
      { name: "twitter:image:alt", content: OG_IMAGE_ALT },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: SITE_NAME,
          alternateName: SITE_TITLE,
          url: `${SITE_URL}/`,
          description: SITE_DESCRIPTION,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Any (web browser)",
          browserRequirements: "Requires JavaScript",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "MYR" },
          image: OG_IMAGE,
          featureList: [
            "Quotations with deposits and second payments",
            "Invoices with discounts",
            "Amounts in Malaysian ringgit (RM)",
            "A4 print and Save as PDF",
            "Documents saved only in the browser",
            "Browser agent API and WebMCP tools",
          ],
        },
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.json" },
      {
        rel: "alternate",
        type: "text/plain",
        title: "LLM Documentation (llms.txt)",
        href: "/llms.txt",
      },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html data-jt-palette="stone" lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `${legacyThemeScript};${themeScript}`,
          }}
        />
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col items-center">
        <a
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-control focus:bg-accent focus:px-4 focus:py-2 focus:text-(--jt-accent-ink)"
          href="#main-content"
        >
          Skip to main content
        </a>
        <ToastProvider>
          <ThemeColor />
          <AgentApi />
          <Navbar />
          <main
            className="mx-auto my-2 w-full max-w-400 grow px-4 md:my-3 md:px-8 lg:px-16 xl:my-4 xl:px-25"
            id="main-content"
          >
            {children}
          </main>
          <Footer />
        </ToastProvider>
        <Scripts />
      </body>
    </html>
  );
}

function ThemeColor() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    for (const meta of document.querySelectorAll<HTMLMetaElement>(
      'meta[name="theme-color"]'
    )) {
      meta.content = THEME_COLORS[resolvedTheme];
    }
  }, [resolvedTheme]);
  return null;
}

function AgentApi() {
  const router = useRouter();
  useEffect(
    () => installAgentApi((target) => router.navigate(target)),
    [router]
  );
  return null;
}
