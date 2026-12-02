import React from "react";
import Image from "next/image";
import Link from "next/link";
import { UNO_MINDA_BRAND } from "@/lib/brand";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-white px-4 py-8 sm:px-6">
      {/* Top Corporate Bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between border-b border-slate-100 pb-4">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src={UNO_MINDA_BRAND.logoPath}
            alt="Uno Minda - Driving The New"
            width={140}
            height={70}
            priority
          />
          <div className="hidden border-l border-slate-200 pl-3 sm:block">
            <p className="text-xs font-bold tracking-wider text-[#0095D9] uppercase">
              {UNO_MINDA_BRAND.entity}
            </p>
            <p className="text-[11px] text-slate-500">
              Enterprise APQP &amp; Stage-Gate Portal
            </p>
          </div>
        </Link>

        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600">
          Plant: BWL 
        </span>
      </header>

      {/* Center Card Area */}
      <main className="mx-auto my-8 w-full max-w-md">{children}</main>

      {/* Bottom Footer */}
      <footer className="mx-auto w-full max-w-5xl border-t border-slate-100 pt-4 text-center text-xs text-slate-400">
        {UNO_MINDA_BRAND.entity} • {UNO_MINDA_BRAND.corporateOffice}
      </footer>
    </div>
  );
}