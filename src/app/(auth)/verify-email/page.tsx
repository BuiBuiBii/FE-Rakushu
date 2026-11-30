"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  KeyRound,
  ArrowRight,
} from "lucide-react";
import { AuthPreviewPanel } from "@/components/auth/auth-preview-panel";
import { cn } from "@/lib/utils";
import { authApi, getAccessToken } from "@/api";
import { getApiErrorMessage, isEmailAlreadyVerifiedError } from "@/lib/api-error";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { showTopToast } from "@/lib/toast-helper";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Email được truyền qua URL query param
  const initialEmail = searchParams.get("email") || "";
  const [email, setEmail] = useState(initialEmail);

  // 6 ô nhập mã OTP
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Trạng thái xử lý & thông báo
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isAlreadyVerified, setIsAlreadyVerified] = useState(false);
  const [redirectCountdown, setRedirectCountdown] = useState(5);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // Đánh dấu đã gửi mã khởi tạo để tránh duplicate trong StrictMode
  const hasSentInitialCode = useRef(false);

  // Tự động focus vào ô đầu tiên khi trang mở
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // 1. Chặn tài khoản đã đăng nhập truy cập lại trang verify
  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = getAccessToken();
      if (token) {
        showToast("Tài khoản của bạn đã được xác thực và đang đăng nhập.", "info");
        router.replace("/video_library");
      }
    }
  }, [router]);

  // 2. Nếu không có email trong query param và chưa đăng nhập, chuyển về trang đăng nhập
  useEffect(() => {
    if (!initialEmail && typeof window !== "undefined") {
      const token = getAccessToken();
      if (token) {
        router.replace("/video_library");
      } else {
        router.replace("/login");
      }
    }
  }, [initialEmail, router]);

  // 3. Đếm ngược 5 giây tự động chuyển về trang Đăng nhập khi tài khoản đã xác thực
  useEffect(() => {
    if (!isAlreadyVerified) return;

    if (redirectCountdown <= 0) {
      router.replace(`/login?email=${encodeURIComponent(email.trim())}`);
      return;
    }

    const timer = setTimeout(() => {
      setRedirectCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isAlreadyVerified, redirectCountdown, email, router]);

  // Tự động gửi mã xác thực ngay lập tức khi vừa vào trang
  useEffect(() => {
    if (!email || !email.includes("@")) return;
    if (hasSentInitialCode.current) return;
    hasSentInitialCode.current = true;

    const sendInitialCode = async () => {
      try {
        await authApi.sendEmailVerificationCode({
          email: email.trim(),
        });
        showToast(`Mã xác thực đã được gửi tới: ${email}`, "success");
        setResendCooldown(60);
        setCanResend(false);
      } catch (err: unknown) {
        console.error("Lỗi khi tự động gửi mã xác thực khởi tạo:", err);
        if (isEmailAlreadyVerifiedError(err)) {
          setIsAlreadyVerified(true);
          showToast(
            "Tài khoản của bạn đã được xác thực trước đó! Tự động chuyển trang sau 5s...",
            "info"
          );
          setErrorMessage("Tài khoản này đã được xác thực trước đó. Đang tự động chuyển đến trang Đăng nhập...");
          return;
        }

        const msg = getApiErrorMessage(
          err,
          "Không thể gửi mã xác thực. Vui lòng bấm Gửi lại mã."
        );
        showToast(msg, "error");
        setErrorMessage(msg);
        setCanResend(true);
        setResendCooldown(0);
      }
    };

    sendInitialCode();
  }, [email, router]);

  // Đếm ngược 60s cho nút gửi lại mã
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [resendCooldown]);

  const showToast = (
    msg: string,
    type?: "success" | "error" | "warning" | "info"
  ) => {
    if (type) {
      showTopToast(msg, type);
    } else {
      const isError =
        msg.toLowerCase().includes("lỗi") ||
        msg.toLowerCase().includes("không thể") ||
        msg.toLowerCase().includes("hợp lệ");
      showTopToast(msg, isError ? "error" : "success");
    }
  };

  // Xử lý thay đổi từng ô số
  const handleDigitChange = (index: number, value: string) => {
    setErrorMessage(null);

    // Chỉ cho phép nhập chữ số
    const cleanValue = value.replace(/\D/g, "");
    if (!cleanValue && value !== "") return;

    const newDigits = [...digits];

    if (cleanValue.length > 0) {
      // Lấy ký tự cuối cùng vừa gõ
      newDigits[index] = cleanValue.slice(-1);
      setDigits(newDigits);

      // Tự động nhảy sang ô tiếp theo
      if (index < 5) {
        inputRefs.current[index + 1]?.focus();
      } else {
        // Nếu đã đủ 6 số, tự động kích hoạt xác thực
        if (newDigits.every((d) => d !== "")) {
          handleVerifyCode(newDigits.join(""));
        }
      }
    } else {
      newDigits[index] = "";
      setDigits(newDigits);
    }
  };

  // Xử lý phím Backspace, ArrowLeft, ArrowRight
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        // Nếu ô hiện tại rỗng, lùi về ô trước và xóa
        const newDigits = [...digits];
        newDigits[index - 1] = "";
        setDigits(newDigits);
        inputRefs.current[index - 1]?.focus();
      } else {
        const newDigits = [...digits];
        newDigits[index] = "";
        setDigits(newDigits);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Xử lý Paste (dán mã 6 số từ clipboard)
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);

    if (pastedData.length > 0) {
      const newDigits = [...digits];
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pastedData[i] || "";
      }
      setDigits(newDigits);

      const nextFocusIndex = Math.min(pastedData.length, 5);
      inputRefs.current[nextFocusIndex]?.focus();

      if (pastedData.length === 6) {
        handleVerifyCode(pastedData);
      }
    }
  };

  // Kích hoạt xác thực mã 6 số
  const handleVerifyCode = async (codeToVerify?: string) => {
    const fullCode = codeToVerify || digits.join("");

    if (fullCode.length < 6) {
      setErrorMessage("Vui lòng nhập đủ 6 chữ số mã xác thực.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await authApi.verify({
        email: email.trim(),
        code: fullCode.trim(),
      });

      // Tự động đăng nhập ngầm để cấp JWT Token cho tài khoản vừa xác thực
      if (typeof window !== "undefined") {
        const rawTempAuth = sessionStorage.getItem("rakushu_temp_auth");
        if (rawTempAuth) {
          try {
            const parsed = JSON.parse(rawTempAuth);
            if (parsed.email === email.trim() && parsed.password) {
              await authApi.login({
                email: parsed.email,
                password: parsed.password,
              });
            }
          } catch (loginErr) {
            console.warn("Không thể tự động đăng nhập ngầm:", loginErr);
          } finally {
            // Xóa ngay lập tức khỏi sessionStorage để đảm bảo an toàn tuyệt đối
            sessionStorage.removeItem("rakushu_temp_auth");
          }
        }
      }

      setIsSuccess(true);
      showToast(
        "Xác thực email thành công! Đang chuyển đến trang tạo hồ sơ...",
        "success"
      );

      // Tự động chuyển hướng sang trang tạo profile sau 1.2s
      const userName = searchParams.get("name") || "";
      setTimeout(() => {
        const nameParam = userName ? `&name=${encodeURIComponent(userName)}` : "";
        router.push(`/create-profile?email=${encodeURIComponent(email)}${nameParam}`);
      }, 1200);
    } catch (err: unknown) {
      if (isEmailAlreadyVerifiedError(err)) {
        setIsAlreadyVerified(true);
        showToast(
          "Tài khoản của bạn đã được xác thực trước đó! Tự động chuyển trang sau 5s...",
          "info"
        );
        setErrorMessage("Tài khoản này đã được xác thực trước đó. Đang tự động chuyển đến trang Đăng nhập...");
        return;
      }

      const msg = getApiErrorMessage(
        err,
        "Mã xác thực không chính xác hoặc đã hết hạn. Vui lòng kiểm tra lại!"
      );
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Gửi lại mã OTP
  const handleResendCode = async () => {
    if (!canResend) return;

    setCanResend(false);
    setDigits(["", "", "", "", "", ""]);
    setErrorMessage(null);
    inputRefs.current[0]?.focus();

    try {
      await authApi.sendEmailVerificationCode({
        email: email.trim(),
      });
      setResendCooldown(60);
      showToast(`Mã xác thực mới đã được gửi tới: ${email}`, "success");
    } catch (err: unknown) {
      if (isEmailAlreadyVerifiedError(err)) {
        setIsAlreadyVerified(true);
        showToast(
          "Tài khoản của bạn đã được xác thực trước đó! Tự động chuyển trang sau 5s...",
          "info"
        );
        setErrorMessage("Tài khoản này đã được xác thực trước đó. Đang tự động chuyển đến trang Đăng nhập...");
        return;
      }

      setCanResend(true);
      const msg = getApiErrorMessage(
        err,
        "Không thể gửi lại mã xác thực. Vui lòng thử lại sau!"
      );
      showToast(msg, "error");
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-screen w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Cột trái: Giao diện Nhập mã OTP 6 số */}
      <div className="w-full lg:w-1/2 bg-white dark:bg-slate-900 flex flex-col p-8 sm:p-12 lg:p-16 border-r border-slate-100 dark:border-slate-800/80 justify-center">
        <div className="max-w-[460px] w-full mx-auto py-6">
          {/* Logo Rakushu */}
          <div className="mb-10">
            <Logo href="/" size="lg" />
          </div>

          {/* Icon Hộp thư & Xác thực */}
          <div className="text-center sm:text-left space-y-3 mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#5B8267]/15 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 text-[#5B8267] dark:text-emerald-400 shadow-sm mb-2">
              <Mail className="w-7 h-7 stroke-[2]" />
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Xác thực địa chỉ email
            </h1>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
              Chúng tôi vừa gửi mã xác thực gồm 6 chữ số đến địa chỉ email của bạn. Vui lòng kiểm tra hộp thư đến (hoặc thư mục Spam).
            </p>

            {/* Email Pill Badge (Readonly) */}
            <div className="pt-1">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-2xs select-all">
                <span className="font-bold">{email}</span>
              </div>
            </div>
          </div>

          {/* Cảnh báo tài khoản đã được xác thực trước đó */}
          {isAlreadyVerified && (
            <div className="mb-6 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="font-bold">Tài khoản này đã được xác thực trước đó.</p>
                  <p className="text-[11px] font-normal text-emerald-700 dark:text-emerald-300 mt-0.5">
                    Tự động chuyển về trang Đăng nhập sau{" "}
                    <strong className="font-extrabold font-mono text-[#5B8267] dark:text-emerald-200 text-xs">
                      {redirectCountdown}s
                    </strong>
                    ...
                  </p>
                </div>
              </div>
              <Link
                href={`/login?email=${encodeURIComponent(email.trim())}`}
                className="px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all text-center shrink-0 shadow-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <span>Đăng nhập ngay</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* Khung Nhập Mã OTP 6 Ô (6-Digit Code Input) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVerifyCode();
            }}
            className="space-y-6"
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3 text-center sm:text-left">
                Nhập mã 6 chữ số
              </label>

              {/* 6 Ô Vuông Nhập Số, có dấu phân tách ở giữa (3 - 3) */}
              <div className="flex items-center justify-between gap-2 sm:gap-2.5">
                {digits.map((digit, index) => (
                  <React.Fragment key={index}>
                    <input
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      onPaste={handlePaste}
                      disabled={isSubmitting || isSuccess || isAlreadyVerified}
                      className={cn(
                        "w-12 h-14 sm:w-14 sm:h-16 text-center text-xl sm:text-2xl font-black font-mono rounded-2xl border-2 transition-all outline-none",
                        digit
                          ? "border-[#5B8267] bg-[#5B8267]/5 text-slate-900 dark:text-white ring-2 ring-[#5B8267]/20 shadow-xs"
                          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 hover:border-slate-300 focus:border-[#5B8267] focus:ring-4 focus:ring-[#5B8267]/20 focus:bg-white dark:focus:bg-slate-800",
                        errorMessage && "border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/50 dark:bg-rose-950/20"
                      )}
                    />

                    {/* Dấu gạch nối giữa chữ số thứ 3 và thứ 4 */}
                    {index === 2 && (
                      <span className="text-slate-300 dark:text-slate-600 font-bold select-none text-lg">
                        —
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Thông báo lỗi nếu mã sai */}
              {errorMessage && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-500 mt-3 animate-in fade-in duration-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Thông báo thành công */}
              {isSuccess && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B8267] dark:text-emerald-400 mt-3 animate-in fade-in duration-200">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Xác thực thành công! Đang chuyển hướng vào Rakushu...</span>
                </div>
              )}
            </div>

            {/* Nút Xác thực */}
            <button
              type="submit"
              disabled={isSubmitting || isSuccess || isAlreadyVerified || digits.some((d) => d === "")}
              className={cn(
                "w-full py-3.5 px-6 rounded-2xl font-bold text-sm transition-all shadow-sm flex items-center justify-center gap-2",
                isSuccess
                  ? "bg-emerald-600 text-white cursor-default"
                  : digits.every((d) => d !== "")
                    ? "bg-[#5B8267] hover:bg-[#4a6b54] text-white active:scale-[0.99] cursor-pointer shadow-md shadow-[#5B8267]/20"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
              )}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Đang kiểm tra mã...</span>
                </>
              ) : isSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Đã xác thực thành công</span>
                </>
              ) : (
                <>
                  <span>Xác thực tài khoản</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Đếm ngược Gửi lại mã & Trợ giúp */}
            <div className="space-y-4 pt-1 text-center">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span>Chưa nhận được mã xác thực? </span>
                {canResend ? (
                  <button
                    type="button"
                    onClick={handleResendCode}
                    className="font-bold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Gửi lại mã ngay
                  </button>
                ) : (
                  <span className="font-semibold text-slate-400 dark:text-slate-500">
                    Gửi lại sau{" "}
                    <span className="font-mono text-[#5B8267] font-bold">
                      {resendCooldown < 10 ? `0${resendCooldown}` : resendCooldown}s
                    </span>
                  </span>
                )}
              </div>

              {/* Liên kết điều hướng phụ */}
              <div className="pt-2 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1 hover:text-[#5B8267] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Đăng ký tài khoản khác</span>
                </Link>

                <Link
                  href="/login"
                  className="hover:text-[#5B8267] transition-colors"
                >
                  <span>Đăng nhập ngay</span>
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Cột phải: Split-Screen Preview Mockup (Thừa hưởng giao diện chuẩn của Auth) */}
      <AuthPreviewPanel />

      {/* Nút chuyển đổi Dark/Light Mode nổi góc dưới */}
      <ThemeToggle />
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-white dark:bg-slate-950 text-xs text-slate-400">
          Đang tải trang xác thực email...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
