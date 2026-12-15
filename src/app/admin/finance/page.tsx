"use client";

import React, { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

function FinanceRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = new URLSearchParams(searchParams.toString());
    query.set("tab", "finance");
    router.replace(`/admin?${query.toString()}`);
  }, [router, searchParams]);

  return (
    <div className="py-20 flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
    </div>
  );
}

export default function AdminFinanceRedirectPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
        </div>
      }
    >
      <FinanceRedirectContent />
    </Suspense>
  );
}
