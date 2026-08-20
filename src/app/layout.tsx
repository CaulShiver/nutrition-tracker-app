import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import Link from "next/link";
import { UserSwitcher } from "./components/user-switcher";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nourish Log",
  description: "Voice-first nutrition logging for clients and coaches.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="px-6 py-5 flex flex-wrap items-center justify-between gap-4 max-w-5xl mx-auto w-full">
          <Link href="/" className="serif text-2xl tracking-tight">
            Nourish Log
          </Link>
          <div className="flex flex-wrap items-center gap-6">
            <nav className="flex gap-6 text-sm text-muted">
              <Link href="/" className="hover:text-ink">
                Today
              </Link>
              <Link href="/week" className="hover:text-ink">
                Week
              </Link>
              <Link href="/coach" className="hover:text-ink">
                Coach
              </Link>
            </nav>
            <UserSwitcher />
          </div>
        </header>
        <main className="flex-1 w-full max-w-5xl mx-auto px-6 pb-16">{children}</main>
      </body>
    </html>
  );
}
