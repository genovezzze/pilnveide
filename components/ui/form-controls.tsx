import { cn } from "@/lib/utils";
import * as React from "react";
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => <input ref={ref} className={cn("h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink outline-none placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10", className)} {...props} />);
Input.displayName = "Input";
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...props }, ref) => <select ref={ref} className={cn("h-10 rounded-lg border border-border bg-white px-3 text-sm text-ink outline-none focus:border-primary", className)} {...props} />);
Select.displayName = "Select";
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => <textarea ref={ref} className={cn("min-h-24 w-full rounded-lg border border-border bg-white p-3 text-sm outline-none focus:border-primary", className)} {...props} />);
Textarea.displayName = "Textarea";
export function Field({ label, error, children, className }: { label: string; error?: string; children: React.ReactNode; className?: string }) { return <label className={cn("grid gap-1.5 text-sm font-medium text-slate-700", className)}><span>{label}</span>{children}{error && <span className="text-xs text-red-600">{error}</span>}</label>; }
