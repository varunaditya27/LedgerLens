import type { Metadata } from "next";
import { Big_Shoulders, Caveat, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Footer } from "@/components/footer";
import { Palette } from "@/components/palette";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { Nav } from "@/components/nav";
import "./globals.css";

const display = Big_Shoulders({ variable: "--f-display", subsets: ["latin"], weight: ["700", "800", "900"] });
const body = IBM_Plex_Sans({ variable: "--f-body", subsets: ["latin"], weight: ["400", "500", "600"] });
const hand = Caveat({ variable: "--f-hand", subsets: ["latin"], weight: ["600"] });
const figure = IBM_Plex_Mono({ variable: "--f-figure", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: "LedgerLens",
  description: "Match every payment to its bank record, and see why greedy matching loses money.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${figure.variable} ${hand.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <a href="#main" className="skip">Skip to the content</a>
        <SmoothScroll />
        <Palette />
        <Nav />
        {children}
        <Footer />
      </body>
    </html>
  );
}
