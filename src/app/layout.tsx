import type { Metadata, Viewport } from "next";
import { Archivo_Black, Figtree, JetBrains_Mono, Montserrat } from "next/font/google";

import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["500", "700"],
  // Keep line metrics stable: a late swap of the display face reflows long
  // headings and causes layout shift on the homepage.
  display: "optional",
  adjustFontFallback: true,
});

const archivoBlack = Archivo_Black({
  variable: "--font-archivo-black",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const title = "Code Yaar | The First 100 & Ambassador Programme";
const description =
  "Join Code Yaar's Global Founding Community — The First 100 cohort and Ambassador Programme. A founding community of learners and aspiring developers worldwide, building practical skills together from day one.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: title,
    template: "%s — Code Yaar",
  },
  description,
  applicationName: "Code Yaar",
  authors: [{ name: "Code Yaar" }],
  openGraph: {
    type: "website",
    siteName: "Code Yaar",
    title,
    description,
    url: "/",
    images: [{ url: "/og-image.webp" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [{ url: "/og-image.webp" }],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f8f5",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${montserrat.variable} ${figtree.variable} ${jetbrainsMono.variable} ${archivoBlack.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="preload"
          as="image"
          href="/brand/hero-mesh.webp"
          fetchPriority="high"
        />

      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-[6px] focus:bg-[#087a52] focus:px-4 focus:py-2 focus:text-[0.875rem] focus:text-white"
        >
          Skip to content
        </a>
        <main id="main" className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}
