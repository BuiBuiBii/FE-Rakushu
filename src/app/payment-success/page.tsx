"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function PaymentSuccessRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Chuyển tiếp ngay lập tức sang /payment kèm toàn bộ tham số VNPay
    const query = searchParams.toString();
    router.replace(`/payment${query ? `?${query}` : ""}`);
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#121614]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-3 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 font-sans font-medium">
          Đang chuyển tiếp đến trang xác nhận thanh toán...
        </p>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#121614]">
          <div className="w-10 h-10 border-3 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PaymentSuccessRedirect />
    </Suspense>
  );
}
