import type { Metadata, Viewport } from "next";
import { schoolSiteUrl } from "@/lib/school-site-url";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { schoolBrandName } from "@/components/site/school-brand";
import "./globals.css";

const robotoCondensed = localFont({
  src: "./fonts/school-ui.woff2",
  weight: "400 900",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(schoolSiteUrl),
  title: { default: schoolBrandName, template: `%s | ${schoolBrandName}` },
  description: "Нийслэлийн 11-р сургуулийн мэдээ, сургалт, багш нар, амжилт болон элсэлтийн мэдээлэл.",
  openGraph: {
    type: "website",
    locale: "mn_MN",
    siteName: schoolBrandName,
    images: [{ url: "/school-bg.jpg", width: 1600, height: 1067, alt: "Нийслэлийн 11-р сургуулийн байр" }],
  },
};

export const viewport: Viewport = { themeColor: "#0b2f63", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="mn" className={`${robotoCondensed.variable} ${robotoCondensed.className}`} data-scroll-behavior="smooth">
      <body>
        {children}
        {process.env.VERCEL === "1" && <Analytics />}
      </body>
    </html>
  );
}
