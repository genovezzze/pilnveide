import { cn } from "@/lib/utils";
export function DataTable({ headers, children, className }: { headers: string[]; children: React.ReactNode; className?: string }) {
  return <div className={cn("overflow-x-auto", className)}><table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="border-b border-border bg-slate-50/70">{headers.map((h) => <th key={h} className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{h}</th>)}</tr></thead><tbody className="divide-y divide-border">{children}</tbody></table></div>;
}
export function Td({ children, className }: { children: React.ReactNode; className?: string }) { return <td className={cn("px-4 py-3.5 text-slate-600", className)}>{children}</td>; }
