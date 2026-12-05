import type { Metadata, Viewport } from "next";
import { Inter, Noto_Serif_Display, Roboto_Mono } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-qoldau",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  axes: ["opsz"],
  display: "swap",
});

/* Landing page only: light high-contrast serif for display, mono for small uppercase labels. */
const serifDisplay = Noto_Serif_Display({
  variable: "--font-serif-display",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["300"],
  display: "swap",
  preload: false,
});

const mono = Roboto_Mono({
  variable: "--font-mono-face",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "Qoldau — SDU University student support", template: "%s · Qoldau" },
  description:
    "Ask once in Kazakh, Russian or English — Qoldau understands your request and routes it to the right SDU University office, then tracks it to resolution.",
  openGraph: {
    title: "Qoldau — SDU University student support",
    description: "One place for every student request at SDU University. AI routing, live tracking, real answers.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${serifDisplay.variable} ${mono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
