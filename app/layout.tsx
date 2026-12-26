import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-condensed",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Krikbuzz Live",
  description: "Live cricket scorecard, predictions, and AI commentary",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowCondensed.variable} dark h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#0B1220] text-[#EEF2F8] font-sans">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
