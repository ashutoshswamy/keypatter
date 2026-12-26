import type { Metadata } from "next";
import localFont from "next/font/local";
import { DEVELOPER, SITE_URL } from "@/lib/site";
import { SWITCHES } from "@/lib/switches";
import "./globals.css";

const park = localFont({ src: "./fonts/NationalPark.woff2", weight: "200 800", variable: "--font-park" });

const title = "Keypatter: mechanical keyboard sounds for Mac";
const description = "Free, open source Mac app that plays a real mechanical switch recording each time you press a key. 13 clicky, tactile and linear switches to try online.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  applicationName: "Keypatter",
  alternates: { canonical: "/" },
  authors: [{ name: DEVELOPER.name, url: DEVELOPER.links[0][1] }],
  creator: DEVELOPER.name,
  openGraph: { title, description, url: "/", siteName: "Keypatter", type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image", title, description },
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-video-preview": -1, "max-snippet": -1 } },
};

const app = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Keypatter",
  description,
  url: `${SITE_URL}/`,
  image: `${SITE_URL}/poster.jpg`,
  screenshot: `${SITE_URL}/menu.png`,
  downloadUrl: `${SITE_URL}/Keypatter.dmg`,
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "macOS 13 or later",
  license: "https://opensource.org/license/mit",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  author: { "@type": "Person", name: DEVELOPER.name, url: DEVELOPER.links[0][1], sameAs: DEVELOPER.links.slice(1).map(([, href]) => href) },
};

const first = SWITCHES[0];
const colours = { "--ground": first.ground, "--cap": first.cap, "--glow": first.glow, "--accent": first.accent, "--ink": first.ink, "--on-cap": first.onCap, "--on-glow": first.onGlow, "--on-accent": first.onAccent } as React.CSSProperties;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={park.variable} style={colours} suppressHydrationWarning>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(app).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
