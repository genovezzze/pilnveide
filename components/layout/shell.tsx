"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
export function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  if (pathname.startsWith("/certificates/")) return <main>{children}</main>;
  return <div className="min-h-screen"><Sidebar open={open} close={() => setOpen(false)} /><div className="lg:pl-[264px]"><Topbar openMenu={() => setOpen(true)} /><main className="mx-auto max-w-[1600px] p-4 md:p-7">{children}</main></div></div>;
}
