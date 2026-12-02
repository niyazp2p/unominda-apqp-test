"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { getStoredAccessToken } from "@/lib/api-client";
import { UNO_MINDA_BRAND } from "@/lib/brand";

export default function RootRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const token = getStoredAccessToken();
    if (token) {
      router.replace("/dashboard");
    } else {
      router.replace("/login");
    }
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white">
      <Image
        src={UNO_MINDA_BRAND.logoPath}
        alt="Uno Minda"
        width={170}
        height={85}
        priority
      />
      <p className="mt-4 text-xs font-semibold text-slate-500">
        Opening Uno Minda APQP Portal...
      </p>
    </main>
  );
}