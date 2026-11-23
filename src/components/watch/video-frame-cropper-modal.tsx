"use client";

import React, { useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Scissors, Check, X, RotateCcw, Loader2, Sparkles } from "lucide-react";

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface VideoFrameCropperModalProps {
  isOpen: boolean;
  frameDataUrl: string | null;
  timestampSeconds: number;
  canUpgradeHd?: boolean;
  isUpgradingHd?: boolean;
  hidden?: boolean;
  onUpgradeToHdFrame?: () => Promise<void>;
  onConfirm: (file: File, previewUrl: string) => void;
  onClose: () => void;
}

function formatShortTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function VideoFrameCropperModal({
  isOpen,
  frameDataUrl,
  timestampSeconds,
  canUpgradeHd = false,
  isUpgradingHd = false,
  hidden = false,
  onUpgradeToHdFrame,
  onConfirm,
  onClose,
}: VideoFrameCropperModalProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    setCropRect(null);
    setDragStart(null);
    setIsExporting(false);
  }, [frameDataUrl, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !frameDataUrl || typeof document === "undefined") {
    return null;
  }

  const getNormalizedPoint = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / (rect.width || 1)));
    const y = Math.min(1, Math.max(0, (clientY - rect.top) / (rect.height || 1)));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    setDragStart(pt);
    setCropRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    const x = Math.min(dragStart.x, pt.x);
    const y = Math.min(dragStart.y, pt.y);
    const w = Math.abs(pt.x - dragStart.x);
    const h = Math.abs(pt.y - dragStart.y);
    setCropRect({ x, y, w, h });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
    setDragStart(null);
    setCropRect((prev) =>
      prev && prev.w >= 0.03 && prev.h >= 0.03 ? prev : null
    );
  };

  const exportCroppedImage = async (useFullFrame: boolean) => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    try {
      setIsExporting(true);
      const natW = img.naturalWidth;
      const natH = img.naturalHeight;

      const activeRect =
        !useFullFrame && cropRect && cropRect.w >= 0.03 && cropRect.h >= 0.03
          ? cropRect
          : { x: 0, y: 0, w: 1, h: 1 };

      const sx = Math.round(activeRect.x * natW);
      const sy = Math.round(activeRect.y * natH);
      const sw = Math.max(1, Math.round(activeRect.w * natW));
      const sh = Math.max(1, Math.round(activeRect.h * natH));

      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92)
      );
      if (!blob) return;

      const timeSlug = formatShortTime(timestampSeconds).replace(":", "-");
      const file = new File([blob], `video-frame-${timeSlug}.jpg`, {
        type: "image/jpeg",
      });
      const previewUrl = URL.createObjectURL(blob);
      onConfirm(file, previewUrl);
    } finally {
      setIsExporting(false);
    }
  };

  const hasValidCrop = Boolean(cropRect && cropRect.w >= 0.03 && cropRect.h >= 0.03);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className={`fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px] animate-in fade-in duration-150 ${
        hidden ? "invisible opacity-0 pointer-events-none" : ""
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shrink-0">
              <Scissors className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Cắt ảnh từ khung hình video
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Thời điểm {formatShortTime(timestampSeconds)} • Kéo chuột trên ảnh để chọn vùng muốn cắt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Crop Area */}
        <div className="p-4 bg-slate-950 flex flex-col items-center justify-center gap-3">
          <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="relative inline-block max-h-[60vh] select-none touch-none cursor-crosshair overflow-hidden rounded-xl border border-slate-700"
          >
            <img
              ref={imgRef}
              src={frameDataUrl}
              alt="Khung hình video"
              draggable={false}
              className="block max-h-[58vh] w-auto max-w-full object-contain pointer-events-none"
            />

            {cropRect && cropRect.w > 0 && cropRect.h > 0 && (
              <>
                {/* Dim outside selected crop area */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 bg-black/55"
                  style={{ height: `${cropRect.y * 100}%` }}
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                  style={{
                    top: `${(cropRect.y + cropRect.h) * 100}%`,
                  }}
                />
                <div
                  className="pointer-events-none absolute left-0 bg-black/55"
                  style={{
                    top: `${cropRect.y * 100}%`,
                    height: `${cropRect.h * 100}%`,
                    width: `${cropRect.x * 100}%`,
                  }}
                />
                <div
                  className="pointer-events-none absolute right-0 bg-black/55"
                  style={{
                    top: `${cropRect.y * 100}%`,
                    height: `${cropRect.h * 100}%`,
                    left: `${(cropRect.x + cropRect.w) * 100}%`,
                  }}
                />

                {/* Active Crop Box */}
                <div
                  className="pointer-events-none absolute border-2 border-[#7ba989] shadow-[0_0_0_1px_rgba(255,255,255,0.4)]"
                  style={{
                    left: `${cropRect.x * 100}%`,
                    top: `${cropRect.y * 100}%`,
                    width: `${cropRect.w * 100}%`,
                    height: `${cropRect.h * 100}%`,
                  }}
                />
              </>
            )}
          </div>

          {hasValidCrop && (
            <button
              type="button"
              onClick={() => setCropRect(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Bỏ vùng chọn (dùng toàn khung hình)</span>
            </button>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            {canUpgradeHd && onUpgradeToHdFrame && (
              <button
                type="button"
                disabled={isExporting || isUpgradingHd}
                onClick={onUpgradeToHdFrame}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 transition-colors cursor-pointer"
                title="Chụp lại khung hình nét HD trực tiếp từ màn hình trình duyệt"
              >
                {isUpgradingHd ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {isUpgradingHd ? "Đang chụp HD..." : "Chụp nét HD"}
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={isExporting || isUpgradingHd}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Huỷ
            </button>

            {hasValidCrop && (
              <button
                type="button"
                disabled={isExporting || isUpgradingHd}
                onClick={() => exportCroppedImage(true)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#5B8267]/40 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors cursor-pointer"
              >
                Dùng toàn khung
              </button>
            )}

            <button
              type="button"
              disabled={isExporting || isUpgradingHd}
              onClick={() => exportCroppedImage(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#476952] text-white shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {hasValidCrop ? "Cắt & Đính kèm" : "Đính kèm khung hình"}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
