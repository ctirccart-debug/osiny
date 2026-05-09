import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { ensureBootstrapData } from "@/lib/bootstrap";
import { validateEnvOnStartup } from "@/lib/env";
import { verifyDbConnection } from "@/lib/prisma";
import { MatrixBackground } from "@/components/matrix-background";
import { MatrixRain } from "@/components/matrix-rain";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Search Admin Panel",
  description: "Secure dashboard with admin controls",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  validateEnvOnStartup();
  try {
    await verifyDbConnection();
    console.info("[startup] database connection ok");
    await ensureBootstrapData();
  } catch {
    console.error("[startup] initialization failed");
    throw new Error("Startup initialization failed");
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="bg-black text-primary">
        <MatrixRain />

        <div className="relative z-10">
          {children}
        </div>

        <Toaster theme="dark" richColors />
      </body>
    </html>
  );
}
