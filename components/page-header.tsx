export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div>{eyebrow && <div className="mb-1 text-xs font-bold uppercase tracking-[.14em] text-primary">{eyebrow}</div>}<h1 className="text-2xl font-bold tracking-tight text-ink md:text-[28px]">{title}</h1><p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-500">{description}</p></div>{action}</div>;
}
