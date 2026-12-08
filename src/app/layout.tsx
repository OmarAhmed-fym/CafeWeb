import type { Metadata, Viewport } from "next";
import { LangProvider } from "@/components/client";
import "./globals.css";

export const metadata: Metadata = { title: "Cafe Order" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body><LangProvider>{children}</LangProvider></body>
    </html>
  );
}
