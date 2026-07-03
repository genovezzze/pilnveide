"use client";

import Link from "next/link";
import { ArrowLeft, Award, Printer } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export function CertificateView({ id }: { id: string }) {
  const { certificates } = useApp();
  const certificate = certificates.find((item) => item.id === id);

  if (!certificate) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="text-xl font-bold">Apliecinājums nav atrasts</h1>
        <p className="mt-2 text-sm text-slate-500">Pārbaudiet saiti vai atgriezieties savā profilā.</p>
        <Link href="/profile"><Button className="mt-5">Atpakaļ uz profilu</Button></Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6 print:bg-white print:p-0">
      <div className="print-hidden mx-auto mb-4 flex max-w-[1050px] justify-between gap-3">
        <Link href="/profile"><Button variant="outline"><ArrowLeft size={16} /> Atpakaļ</Button></Link>
        <Button onClick={() => window.print()}><Printer size={16} /> Drukāt / saglabāt PDF</Button>
      </div>
      <article className="certificate-page relative mx-auto aspect-[1.414/1] max-w-[1050px] overflow-hidden bg-white p-[7%] shadow-xl print:max-w-none print:shadow-none">
        <div className="absolute inset-5 border-2 border-[#123f69]" />
        <div className="absolute inset-8 border border-[#c8a85b]" />
        <div className="relative flex h-full flex-col items-center text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[#123f69] text-white"><Award size={32} /></div>
          <div className="mt-4 text-xs font-bold uppercase tracking-[.28em] text-[#123f69]">Ventspils valstspilsēta</div>
          <h1 className="mt-7 font-serif text-4xl font-bold uppercase tracking-[.08em] text-[#123f69] md:text-6xl">Apliecinājums</h1>
          <p className="mt-6 text-sm text-slate-500">apliecina, ka</p>
          <h2 className="mt-3 border-b border-[#c8a85b] px-10 pb-2 font-serif text-3xl font-semibold md:text-4xl">{certificate.userName}</h2>
          <p className="mt-6 max-w-3xl text-sm leading-7 text-slate-600 md:text-base">
            ir pabeidzis profesionālās pilnveides kursu
          </p>
          <h3 className="mt-2 max-w-3xl text-xl font-bold text-[#123f69] md:text-2xl">“{certificate.courseTitle}”</h3>
          <p className="mt-3 text-sm text-slate-600">Kopējais apjoms: <b>{certificate.hours} stundas</b></p>

          <div className="mt-auto grid w-full grid-cols-3 items-end gap-5 text-xs text-slate-500">
            <div className="text-left">
              <div className="border-b pb-2 font-semibold text-slate-700">{formatDate(certificate.completedAt, true)}</div>
              <div className="mt-2">Izsniegšanas datums</div>
            </div>
            <div>
              <div className="font-semibold text-slate-700">{certificate.provider || "Ventspils Izglītības pārvalde"}</div>
              <div className="mt-2">Kursa nodrošinātājs</div>
            </div>
            <div className="text-right">
              <div className="border-b pb-2 font-semibold text-slate-700">{certificate.instructor || "—"}</div>
              <div className="mt-2">Kursu vadītājs</div>
            </div>
          </div>
          <div className="mt-6 text-[10px] tracking-wide text-slate-400">Apliecinājuma Nr. {certificate.id}</div>
        </div>
      </article>
    </div>
  );
}
