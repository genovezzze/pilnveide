import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/app-provider";
import { Shell } from "@/components/layout/shell";

const inter = Inter({ subsets: ["latin", "latin-ext"] });
export const metadata: Metadata = { title: "Ventspils pedagogu profesionālā pilnveide", description: "Vienota profesionālās pilnveides platforma Ventspils pedagogiem" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="lv"><body className={inter.className}><AppProvider><Shell>{children}</Shell></AppProvider></body></html>;
}
