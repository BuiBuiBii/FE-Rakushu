"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function PaymentFailureRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (!params.get("vnp_ResponseCode")) {
      params.set("vnp_ResponseCode", "99");
    }
    router.replace(`/payment?${params.toString()}`);
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#121614]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-3 border-rose-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 font-sans font-medium">
          Đang chuyển tiếp đến trang kết quả thanh toán...
        </p>
      </div>
    </div>
  );
}

export default function PaymentFailurePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#121614]">
          <div className="w-10 h-10 border-3 border-rose-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PaymentFailureRedirect />
    </Suspense>
  );
}
