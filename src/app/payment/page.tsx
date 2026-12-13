"use client";

import React, { Suspense, useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Home, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckoutBreadcrumb } from "@/components/payment/checkout-breadcrumb";
import { OrderSummarySidebar } from "@/components/payment/order-summary-sidebar";
import { CheckoutPaymentMethods } from "@/components/payment/checkout-payment-methods";
import { CheckoutSuccessView } from "@/components/payment/checkout-success-view";
import { CheckoutFailureView } from "@/components/payment/checkout-failure-view";
import { mapPlanItemToPricingPlan } from "@/services/subscription-data";
import { planApi, paymentApi, subscriptionApi } from "@/api";
import {
  PaymentStep,
  PaymentMethodType,
  VoucherCode,
  PaymentOrderSummary,
} from "@/types/payment";
import {
  PENDING_VNPAY_STORAGE_KEY,
  extractPaymentList,
  findLatestPendingPayment,
  isPendingPaymentStatus,
} from "@/lib/payment-utils";
import { BillingCycle, PricingPlan } from "@/types/subscription";

// Gliding animation variants for step transitions
const stepVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 36 : -36,
    opacity: 0,
    filter: "blur(2px)",
  }),
  center: {
    x: 0,
    opacity: 1,
    filter: "blur(0px)",
    transition: {
      duration: 0.3,
      ease: [0.22, 1, 0.36, 1], // Smooth cubic-bezier glide
    },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -36 : 36,
    opacity: 0,
    filter: "blur(2px)",
    transition: {
      duration: 0.22,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
};

const findPlanFromVnPayReturn = (
  mappedPlans: PricingPlan[],
  params: ReturnType<typeof useSearchParams>
): PricingPlan | undefined => {
  const vnpOrderInfo = (params.get("vnp_OrderInfo") || "").trim().toLowerCase();
  const vnpAmountRaw = params.get("vnp_Amount");
  const paidAmount = vnpAmountRaw ? parseInt(vnpAmountRaw, 10) / 100 : NaN;

  if (vnpOrderInfo) {
    const candidates = mappedPlans
      .map((p) => ({
        plan: p,
        baseName: p.name.replace(/\s*\([^)]*\)\s*/g, "").trim().toLowerCase(),
        code: (p.code || "").trim().toLowerCase(),
      }))
      .sort((a, b) => b.baseName.length - a.baseName.length);

    const byName = candidates.find(
      ({ baseName, code }) =>
        (baseName && vnpOrderInfo.includes(baseName)) ||
        (code && vnpOrderInfo.includes(code))
    );
    if (byName) return byName.plan;
  }

  if (typeof window !== "undefined") {
    try {
      const savedRaw = sessionStorage.getItem(PENDING_VNPAY_STORAGE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw) as { planId?: string; planCode?: string };
        const bySaved = mappedPlans.find(
          (p) =>
            (saved.planId && p.id === saved.planId) ||
            (saved.planCode && p.code?.toLowerCase() === saved.planCode.toLowerCase())
        );
        if (bySaved) return bySaved;
      }
    } catch { }
  }

  if (!Number.isNaN(paidAmount) && paidAmount > 0) {
    const byAmount = mappedPlans.find((p) => p.priceMonthly === paidAmount);
    if (byAmount) return byAmount;
  }

  return undefined;
};

// Helper kiểm tra xem transaction có còn hợp lệ để chuyển hướng không
function PaymentCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL query params
  const initialPlanParam = searchParams.get("plan");
  const initialCycleParam = searchParams.get("cycle") as BillingCycle | null;

  // Wizard Step: "payment" -> "confirm"
  const [currentStep, setCurrentStep] = useState<PaymentStep>(() => {
    return searchParams.get("vnp_ResponseCode") ? "confirm" : "payment";
  });
  const [direction, setDirection] = useState<number>(1); // 1 = forward, -1 = back

  // Selected payment method & order note
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>("vnpay");
  const [orderNote, setOrderNote] = useState("không cần");

  // Payment processing states
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [currentPaymentId, setCurrentPaymentId] = useState<string | null>(null);

  // Plans list & loading (Loaded dynamically from API)
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    planApi
      .getPlans()
      .then((data) => {
        if (isMounted && data && data.length > 0) {
          const mapped = data.map(mapPlanItemToPricingPlan);
          setPlans(mapped);
          if (initialPlanParam) {
            const matched = mapped.find(
              (p) =>
                p.id === initialPlanParam ||
                p.code?.toLowerCase() === initialPlanParam.toLowerCase()
            );
            setSelectedPlanId(matched ? matched.id : mapped[0].id);
          } else if (searchParams.get("vnp_ResponseCode")) {
            const matchedFromReturn = findPlanFromVnPayReturn(mapped, searchParams);
            setSelectedPlanId(
              (prev) => prev || matchedFromReturn?.id || mapped[0].id
            );
          } else {
            setSelectedPlanId((prev) => prev || mapped[0].id);
          }
        }
      })
      .catch((err) => console.error("Lỗi khi tải danh sách gói cho thanh toán:", err))
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [initialPlanParam, searchParams]);

  // Selected Plan
  const [selectedPlanId, setSelectedPlanId] = useState<string>(() => {
    return initialPlanParam || "";
  });

  // Billing Cycle
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(() => {
    if (initialCycleParam === "monthly" || initialCycleParam === "yearly") {
      return initialCycleParam;
    }
    return "monthly";
  });

  // Applied Voucher
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherCode | null>(null);

  // Completed Order Summary
  const [completedOrder, setCompletedOrder] = useState<PaymentOrderSummary | null>(null);

  // Stable Order Code
  const [orderCode, setOrderCode] = useState<string>("");

  useEffect(() => {
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    setOrderCode(`RAK-${randomDigits}`);
  }, []);

  // Khôi phục giao dịch đang chờ thanh toán nếu người dùng bấm Back hoặc điều hướng từ chi tiết hóa đơn
  useEffect(() => {
    if (searchParams.get("vnp_ResponseCode")) return;

    const paymentIdParam = searchParams.get("paymentId");
    let active = true;
    const restorePendingPayment = async () => {
      if (paymentIdParam) {
        try {
          const detail = await paymentApi.getPaymentById(paymentIdParam);
          if (active && isPendingPaymentStatus(detail?.status, detail?.expiredAt)) {
            setCurrentPaymentId(detail.id);
            const fallbackPlanId = detail.planId || detail.plan?.id;
            if (!initialPlanParam && fallbackPlanId) {
              setSelectedPlanId(fallbackPlanId);
            }
            return;
          }
        } catch {
          // Tiếp tục fallback bên dưới
        }
      }

      try {
        const myPaymentsRes = await paymentApi.getMyPayments();
        const activePending = findLatestPendingPayment(
          extractPaymentList(myPaymentsRes)
        );

        if (active && activePending?.id) {
          setCurrentPaymentId(activePending.id);
          return;
        }
      } catch {
        // Fallback sang sessionStorage
      }

      if (typeof window !== "undefined") {
        try {
          const savedRaw = sessionStorage.getItem(PENDING_VNPAY_STORAGE_KEY);
          if (savedRaw) {
            const saved = JSON.parse(savedRaw) as { paymentId?: string };
            if (saved?.paymentId) {
              const detail = await paymentApi.getPaymentById(saved.paymentId);
              if (active && isPendingPaymentStatus(detail?.status, detail?.expiredAt)) {
                setCurrentPaymentId(detail.id);
              }
            }
          }
        } catch {
          // Bỏ qua nếu không khôi phục được
        }
      }
    };

    restorePendingPayment();
    return () => {
      active = false;
    };
  }, [searchParams, initialPlanParam]);

  // Update if query params change
  useEffect(() => {
    if (initialPlanParam) {
      setSelectedPlanId(initialPlanParam);
    }
    if (initialCycleParam === "monthly" || initialCycleParam === "yearly") {
      setBillingCycle(initialCycleParam);
    }
  }, [initialPlanParam, initialCycleParam]);

  const selectedPlan: PricingPlan | null = useMemo(() => {
    if (plans.length === 0) return null;
    return (
      plans.find((p) => p.id === selectedPlanId) ||
      plans.find((p) => p.code?.toLowerCase() === selectedPlanId?.toLowerCase()) ||
      plans[0]
    );
  }, [plans, selectedPlanId]);

  // Compute final price
  const rawPrice = selectedPlan
    ? billingCycle === "yearly"
      ? (selectedPlan.priceYearly || 0) * 12
      : selectedPlan.priceMonthly || 0
    : 0;

  let discountAmount = 0;
  if (appliedVoucher) {
    if (appliedVoucher.discountPercent) {
      discountAmount = Math.round(
        (rawPrice * appliedVoucher.discountPercent) / 100
      );
    } else if (appliedVoucher.discountAmount) {
      discountAmount = appliedVoucher.discountAmount;
    }
  }

  const finalTotal = Math.max(0, rawPrice - discountAmount);

  // Check if user is redirected back from VNPay Sandbox
  useEffect(() => {
    const vnpResponseCode = searchParams.get("vnp_ResponseCode");
    if (!vnpResponseCode || !selectedPlan) return;

    const vnpTxnRef = searchParams.get("vnp_TxnRef") || "";
    const vnpTransactionNo = searchParams.get("vnp_TransactionNo") || "";
    const vnpAmountRaw = searchParams.get("vnp_Amount");
    const paidAmount = vnpAmountRaw ? parseInt(vnpAmountRaw, 10) / 100 : finalTotal;

    const now = new Date();
    const formattedNow = `${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")} ${now.getDate().toString().padStart(2, "0")}/${(
        now.getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}/${now.getFullYear()}`;

    const expiryDate = new Date(now);
    if (billingCycle === "yearly") {
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    } else {
      expiryDate.setMonth(expiryDate.getMonth() + 1);
    }
    const formattedExpiry = `${expiryDate.getDate().toString().padStart(2, "0")}/${(
      expiryDate.getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}/${expiryDate.getFullYear()}`;

    if (vnpResponseCode === "00") {
      setCurrentPaymentId(null);

      setCompletedOrder({
        orderCode: vnpTxnRef || `VNP-${vnpTransactionNo}` || orderCode || "VNPAY-SUCCESS",
        planId: selectedPlan?.id || "",
        planName: selectedPlan?.name || "Gói học Rakushu",
        billingCycle,
        unitPrice: paidAmount || rawPrice,
        totalBeforeDiscount: paidAmount || rawPrice,
        discountAmount: 0,
        finalTotal: paidAmount || rawPrice,
        paymentMethod: "vnpay",
        customerName: "Học viên Rakushu",
        customerEmail: "",
        note: "Thanh toán thành công qua VNPay Sandbox",
        createdAt: formattedNow,
        expiryDate: formattedExpiry,
        transactionId: vnpTransactionNo,
        status: "success",
        responseCode: "00",
      });

      if (typeof window !== "undefined") {
        sessionStorage.removeItem(PENDING_VNPAY_STORAGE_KEY);
        localStorage.setItem("rakushu_has_active_vip", "true");
        window.dispatchEvent(new Event("rakushu_subscription_updated"));
      }

      setCurrentStep("confirm");
    } else {
      // Khi giao dịch trên VNPay bị hủy, hết hạn hoặc thất bại:
      console.warn("Giao dịch VNPay không thành công hoặc hết hạn, mã phản hồi:", vnpResponseCode);

      const isExpired = vnpResponseCode === "11";
      let failureReason = `Giao dịch không thành công (Mã phản hồi: ${vnpResponseCode}).`;
      if (vnpResponseCode === "11") {
        failureReason = "Giao dịch đã hết hạn chờ thanh toán (quá 15 phút).";
      } else if (vnpResponseCode === "24") {
        failureReason = "Bạn đã hủy giao dịch trên cổng thanh toán VNPay.";
      } else if (vnpResponseCode === "51") {
        failureReason = "Tài khoản của bạn không đủ số dư để thực hiện giao dịch.";
      } else if (vnpResponseCode === "79") {
        failureReason = "Nhập sai mật khẩu xác thực OTP vượt quá số lần quy định.";
      }

      setCompletedOrder({
        orderCode: vnpTxnRef || `VNP-${vnpTransactionNo}` || orderCode || "VNPAY-ORDER",
        planId: selectedPlan?.id || "",
        planName: selectedPlan?.name || "Gói học Rakushu",
        billingCycle,
        unitPrice: paidAmount || rawPrice,
        totalBeforeDiscount: paidAmount || rawPrice,
        discountAmount: 0,
        finalTotal: paidAmount || rawPrice,
        paymentMethod: "vnpay",
        customerName: "Học viên Rakushu",
        customerEmail: "",
        note: failureReason,
        createdAt: formattedNow,
        expiryDate: formattedExpiry,
        transactionId: vnpTransactionNo,
        status: isExpired ? "expired" : "failed",
        responseCode: vnpResponseCode,
        failureReason,
      });

      // Chuyển sang bước HOÀN TẤT hiển thị giao diện thất bại (màu đỏ)
      setCurrentStep("confirm");
    }
  }, [searchParams, selectedPlan, billingCycle, finalTotal, rawPrice, orderCode]);

  // Navigation handlers with direction
  const handleProceedToPayment = async () => {
    setPaymentError(null);

    // Cách 2: Nếu là VNPAY, gọi chuỗi API và chuyển hướng thẳng sang URL sandbox
    if (selectedMethod === "vnpay") {
      if (!selectedPlan?.id) {
        setPaymentError("Vui lòng chọn một gói học trước khi thanh toán.");
        return;
      }

      setIsProcessingPayment(true);
      try {
        let paymentId: string | null = currentPaymentId;

        // 1. Kiểm tra trạng thái paymentId: chỉ reset khi payment thực sự đã kết thúc/hết hạn trên backend hoặc khác gói
        if (paymentId) {
          try {
            const paymentDetail = await paymentApi.getPaymentById(paymentId);
            const pStatus = (paymentDetail?.status || "").toLowerCase();
            const isDifferentPlan =
              paymentDetail?.planId && paymentDetail.planId !== selectedPlan.id;

            // Nếu status là "pending" hoặc "inprocess", Payment vẫn còn hiệu lực để tạo transaction mới!
            const isFinishedOrExpired =
              pStatus.includes("expire") ||
              pStatus.includes("cancel") ||
              pStatus.includes("complete") ||
              pStatus.includes("success");

            if (isFinishedOrExpired || isDifferentPlan) {
              console.log(
                "Payment cũ đã kết thúc/hết hạn hoặc khác gói (status:",
                pStatus,
                "diffPlan:",
                isDifferentPlan,
                "). Reset để tạo mới."
              );
              paymentId = null;
              setCurrentPaymentId(null);
            } else {
              console.log("Payment vẫn giữ trạng thái Pending, tiếp tục sử dụng để tạo transaction mới:", paymentId);
            }
          } catch (checkErr) {
            console.warn("Không thể kiểm tra paymentId cũ, reset để tạo mới:", checkErr);
            paymentId = null;
            setCurrentPaymentId(null);
          }
        }

        // 2. Nếu chưa có paymentId (hoặc đã hết hạn), thử tạo mới hoặc lấy lại đơn đang Pending từ server
        if (!paymentId) {
          try {
            console.log("Calling createPayment for planId:", selectedPlan.id);
            paymentId = await paymentApi.createPayment({ planId: selectedPlan.id });
            console.log("Created fresh paymentId:", paymentId);
          } catch (createErr: any) {
            const errData = createErr.response?.data;
            // Nếu đã có sẵn đơn đang Pending (PAYMENT.SOME_PAYMENT_IN_PROCESS):
            if (
              errData?.errorCode === "PAYMENT.SOME_PAYMENT_IN_PROCESS" ||
              errData?.detail?.includes("already in process")
            ) {
              console.log("Phát hiện đơn đang Pending trên tài khoản. Đang lấy paymentId từ server để tiếp tục...");
              try {
                const myPaymentsRes = await paymentApi.getMyPayments();
                const pendingFromMe = findLatestPendingPayment(
                  extractPaymentList(myPaymentsRes)
                );
                if (pendingFromMe?.id) {
                  paymentId = pendingFromMe.id;
                  console.log("Lấy được paymentId đang Pending từ /api/payments/me:", paymentId);
                }

                if (!paymentId) {
                  const subData = await subscriptionApi.getMySubscriptions();
                  const pendingSub = subData.items?.find((s) => {
                    if (!s.payment?.id) return false;
                    const sStatus = (s.status || "").toLowerCase();
                    const pStatus = (s.payment?.status || "").toLowerCase();
                    const isNotExpired =
                      !sStatus.includes("expire") && !pStatus.includes("expire");
                    return (
                      isNotExpired &&
                      (sStatus === "pending" ||
                        pStatus === "pending" ||
                        pStatus === "inprocess")
                    );
                  });
                  if (pendingSub?.payment?.id) {
                    paymentId = pendingSub.payment.id;
                    console.log("Lấy được paymentId đang Pending từ server:", paymentId);
                  }
                }
              } catch (subErr) {
                console.warn("Không thể tra cứu giao dịch đang chờ:", subErr);
              }
            }

            if (!paymentId) {
              throw createErr;
            }
          }
        }

        if (!paymentId) {
          throw new Error("Không thể xác định phiên thanh toán.");
        }

        setCurrentPaymentId(paymentId);

        // 3. Tạo một Transaction mới cho Payment này
        let createdTxRes: any = null;
        try {
          console.log("Creating new transaction for paymentId:", paymentId, "provider: VNPAY");
          createdTxRes = await paymentApi.createTransaction(paymentId, { provider: "VNPAY" });
          console.log("New transaction response:", createdTxRes);
        } catch (createTxErr: any) {
          const errDetail = (
            createTxErr.response?.data?.detail ||
            createTxErr.response?.data?.message ||
            ""
          ).toLowerCase();

          // Nếu backend thông báo Payment đã expired, cancelled hoặc không hợp lệ:
          // Xóa và tạo một Payment mới sạch sẽ
          if (
            errDetail.includes("expire") ||
            errDetail.includes("cancel") ||
            errDetail.includes("invalid") ||
            createTxErr.response?.status === 400
          ) {
            console.log("Payment đã expired/cancelled hoặc không hợp lệ, tự động tạo mới Payment...");
            paymentId = await paymentApi.createPayment({ planId: selectedPlan.id });
            setCurrentPaymentId(paymentId);
            createdTxRes = await paymentApi.createTransaction(paymentId, { provider: "VNPAY" });
            console.log("New transaction response after recreation:", createdTxRes);
          } else {
            console.warn(
              "createTransaction warning:",
              createTxErr.response?.data || createTxErr
            );
          }
        }

        const directUrl =
          typeof createdTxRes === "string" && createdTxRes.startsWith("http")
            ? createdTxRes
            : createdTxRes?.url || createdTxRes?.data?.url;

        let targetUrl = directUrl;

        if (!targetUrl) {
          // 3. Lấy danh sách Transaction của Payment
          const transactions = await paymentApi.getTransactions(paymentId);
          console.log("All transactions for paymentId:", transactions);

          const createdTxId =
            typeof createdTxRes === "string"
              ? createdTxRes
              : createdTxRes?.id || createdTxRes?.data?.id;

          // Lấy Transaction mới nhất có URL (ưu tiên theo ID vừa tạo, hoặc createdAt giảm dần)
          let targetTx =
            (createdTxId && transactions.find((t) => t.id === createdTxId && t.url)) ||
            transactions
              .filter(
                (t) =>
                  t.url &&
                  t.url.trim().length > 0 &&
                  (t.status || "").toLowerCase() !== "cancelled"
              )
              .sort(
                (a, b) =>
                  new Date(b.createdAt || 0).getTime() -
                  new Date(a.createdAt || 0).getTime()
              )[0] ||
            transactions.filter((t) => t.url && t.url.trim().length > 0).pop() ||
            transactions[0];

          targetUrl = targetTx?.url;
        }

        // 4. Chuyển hướng người dùng sang VNPay Sandbox
        if (targetUrl) {
          if (typeof window !== "undefined") {
            sessionStorage.setItem(
              PENDING_VNPAY_STORAGE_KEY,
              JSON.stringify({
                planId: selectedPlan.id,
                planCode: selectedPlan.code,
                paymentId,
              })
            );
          }
          console.log("Redirecting to VNPay Sandbox URL:", targetUrl);
          window.location.href = targetUrl;
        } else {
          throw new Error("Không tìm thấy đường link cổng thanh toán VNPay từ máy chủ.");
        }
      } catch (err: any) {
        console.error("Lỗi khởi tạo thanh toán VNPay:", err);
        console.error("Chi tiết response lỗi:", err.response?.data);

        let errorMsg = "Có lỗi xảy ra khi tạo giao dịch VNPay. Vui lòng thử lại.";
        if (err.response?.data) {
          const data = err.response.data;
          if (data.errors && typeof data.errors === "object") {
            const details = Object.entries(data.errors)
              .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(", ") : msgs}`)
              .join(" | ");
            errorMsg = details || data.title || errorMsg;
          } else if (data.message) {
            errorMsg = data.message;
          } else if (data.detail) {
            errorMsg = data.detail;
          } else if (data.title && data.title !== "Validation") {
            errorMsg = data.title;
          }
        } else if (err.message) {
          errorMsg = err.message;
        }

        setPaymentError(errorMsg);
        setIsProcessingPayment(false);
      }
    } else {
      // Phương thức khác nếu chưa kết nối cổng
      setPaymentError("Phương thức này đang bảo trì. Vui lòng chọn cổng thanh toán VNPay.");
    }
  };

  // Cancel current active payment
  const handleCancelPayment = async () => {
    if (isCancelling) return;

    const confirmed = window.confirm("Bạn có chắc chắn muốn hủy phiên thanh toán này?");
    if (!confirmed) return;

    setIsCancelling(true);
    try {
      let paymentId = currentPaymentId;

      if (!paymentId) {
        try {
          const subData = await subscriptionApi.getMySubscriptions();
          const pendingSub = subData.items?.find((s) => {
            const sStatus = (s.status || "").toLowerCase();
            const pStatus = (s.payment?.status || "").toLowerCase();
            return (
              s.payment?.id &&
              (sStatus === "pending" ||
                pStatus === "pending" ||
                pStatus === "inprocess")
            );
          });
          if (pendingSub?.payment?.id) {
            paymentId = pendingSub.payment.id;
          }
        } catch (subErr) {
          console.warn("Không thể tra cứu pending subscription:", subErr);
        }
      }

      if (paymentId) {
        console.log("Đang gọi cancelPayment cho paymentId:", paymentId);
        try {
          await paymentApi.cancelPayment({ paymentId });
          console.log("Đã hủy payment thành công trên backend.");
        } catch (cancelErr: any) {
          console.warn(
            "Backend cancelPayment warning (có thể đã bị hủy trước đó):",
            cancelErr?.response?.data || cancelErr
          );
        }
      }
    } catch (err) {
      console.error("Lỗi khi hủy thanh toán:", err);
    } finally {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(PENDING_VNPAY_STORAGE_KEY);
        window.history.replaceState({}, "", window.location.pathname);
      }
      setCurrentPaymentId(null);
      setCompletedOrder(null);
      setPaymentError(null);
      setIsProcessingPayment(false);
      setIsRetrying(false);
      setIsCancelling(false);
      setDirection(-1);
      setCurrentStep("payment");
    }
  };

  // Retry transaction cleanly
  const handleRetryTransaction = async () => {
    if (isRetrying) return;
    setIsRetrying(true);
    setPaymentError(null);

    // Xóa ngay vnp_* query params để không trigger lại failure effect
    if (typeof window !== "undefined") {
      window.history.replaceState({}, "", window.location.pathname);
    }

    setCompletedOrder(null);
    setDirection(-1);
    setCurrentStep("payment");

    try {
      await handleProceedToPayment();
    } catch (err) {
      console.error("Lỗi khi thanh toán lại:", err);
    } finally {
      setIsRetrying(false);
    }
  };

  const handleFinishPayment = () => {
    if (!selectedPlan) return;
    const now = new Date();
    const formattedNow = `${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")} ${now.getDate().toString().padStart(2, "0")}/${(
        now.getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}/${now.getFullYear()}`;

    const expiryDate = new Date(now);
    if (billingCycle === "yearly") {
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    } else {
      expiryDate.setMonth(expiryDate.getMonth() + 1);
    }
    const formattedExpiry = `${expiryDate.getDate().toString().padStart(2, "0")}/${(
      expiryDate.getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}/${expiryDate.getFullYear()}`;

    setCompletedOrder({
      orderCode,
      planId: selectedPlan.id,
      planName: selectedPlan.name,
      billingCycle,
      unitPrice: rawPrice,
      totalBeforeDiscount: rawPrice,
      discountAmount,
      finalTotal,
      voucherCode: appliedVoucher?.code,
      paymentMethod: selectedMethod,
      customerName: "Nguyễn Văn Hùng",
      customerEmail: "hung.nguyen@rakushu.io",
      note: orderNote,
      createdAt: formattedNow,
      expiryDate: formattedExpiry,
    });

    setDirection(1);
    setCurrentStep("confirm");

    if (typeof window !== "undefined") {
      localStorage.setItem("rakushu_has_active_vip", "true");
      window.dispatchEvent(new Event("rakushu_subscription_updated"));
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (isLoading || !selectedPlan) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#2D3436] dark:text-slate-100 font-sans pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
          <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
          <div className="h-10 w-72 bg-slate-200 dark:bg-slate-800 rounded-full animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 xl:col-span-8 bg-white dark:bg-slate-900 rounded-3xl p-6 h-96 border border-slate-200/90 dark:border-slate-800 animate-pulse" />
            <div className="lg:col-span-5 xl:col-span-4 bg-white dark:bg-slate-900 rounded-3xl p-6 h-96 border border-slate-200/90 dark:border-slate-800 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#2D3436] dark:text-slate-100 font-sans transition-colors duration-200 pb-16 overflow-x-hidden">
      {/* Top Breadcrumb + Stepper Row (No Thanh Toán header) */}
      <div className="w-full pt-1">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-200/80 dark:border-slate-800/80">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap"
          >
            <Link
              href="/video_library"
              className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors font-medium"
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>Kho video</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <Link
              href="/subscription"
              className="hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors font-medium"
            >
              Gói học &amp; Nâng cấp
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-semibold text-[#5B8267] dark:text-[#88be96]">
              {currentStep === "confirm" ? "Kết quả giao dịch" : "Thanh toán"}
            </span>
          </nav>

          <CheckoutBreadcrumb
            currentStep={currentStep}
            resultStatus={completedOrder?.status || "success"}
          />
        </div>

        <div className="max-w-6xl mx-auto">

          {/* Main Content with Gliding Step Animation */}
          <div className="relative">
            <AnimatePresence mode="wait" custom={direction}>
              {/* Step 1: Chọn phương thức */}
              {currentStep === "payment" && (
                <motion.div
                  key="step-payment"
                  custom={direction}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                >
                  {/* Left Column: 2 phương thức thanh toán & nút thanh toán */}
                  <div className="lg:col-span-7 xl:col-span-8">
                    <CheckoutPaymentMethods
                      selectedMethod={selectedMethod}
                      onSelectMethod={setSelectedMethod}
                      onProceedToPayment={handleProceedToPayment}
                      isLoading={isProcessingPayment}
                      errorMessage={paymentError}
                    />
                  </div>

                  {/* Right Column: Tóm tắt đơn hàng (Sticky) */}
                  <div className="lg:col-span-5 xl:col-span-4">
                    <OrderSummarySidebar
                      selectedPlan={selectedPlan}
                      billingCycle={billingCycle}
                      appliedVoucher={appliedVoucher}
                      onPlanChange={setSelectedPlanId}
                      onBillingCycleChange={setBillingCycle}
                      onApplyVoucher={setAppliedVoucher}
                      plans={plans}
                      onCancelOrder={currentPaymentId ? handleCancelPayment : undefined}
                      isCancelling={isCancelling}
                    />
                  </div>
                </motion.div>
              )}

              {/* Step 2: Xác nhận & Hoàn tất (Thành công: Xanh lá, Thất bại/Expired: Đỏ) */}
              {currentStep === "confirm" && (
                <motion.div
                  key="step-confirm"
                  custom={direction}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  {completedOrder ? (
                    completedOrder.status === "success" ? (
                      <CheckoutSuccessView
                        orderSummary={completedOrder}
                        planFeatures={selectedPlan?.features}
                        periodLabel={selectedPlan?.periodLabel}
                      />
                    ) : (
                      <CheckoutFailureView
                        orderSummary={completedOrder}
                        planFeatures={selectedPlan?.features}
                        periodLabel={selectedPlan?.periodLabel}
                        onRetry={handleRetryTransaction}
                        onCancel={handleCancelPayment}
                        isRetrying={isRetrying}
                        isCancelling={isCancelling}
                      />
                    )
                  ) : (
                    <div className="py-24 flex flex-col items-center justify-center gap-3">
                      <div className="w-9 h-9 border-3 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
                      <p className="text-sm text-slate-500 font-sans font-medium">
                        Đang xử lý kết quả giao dịch...
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-slate-950">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-slate-500 font-sans font-medium">
              Đang chuẩn bị trang thanh toán...
            </p>
          </div>
        </div>
      }
    >
      <PaymentCheckoutContent />
    </Suspense>
  );
}
