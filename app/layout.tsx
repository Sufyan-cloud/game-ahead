import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

const title = "Game Ahead: the year ahead in games";
const description = "A calendar of upcoming video games. See what’s out when, keep a list, and spot the dates that move.";

export const metadata: Metadata = {
  metadataBase: new URL(new URL(site.url).origin), // Next adds /game-ahead itself
  title: { default: title, template: "%s · Game Ahead" },
  description,
  openGraph: { title, description, siteName: site.name, type: "website", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#191a33", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={archivo.variable}>
      <body>
        <a href="#main" className="skip">Skip to the content</a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="relative outline-none">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
