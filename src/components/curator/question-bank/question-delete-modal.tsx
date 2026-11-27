"use client";

import React, { useEffect, useState } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { BankQuestionDto } from "@/types/srs-api";
import { srsApi } from "@/api/srs.api";
import { extractApiErrorMessage } from "@/types/question-bank";
import toast from "react-hot-toast";

interface QuestionDeleteModalProps {
  question: BankQuestionDto | null;
  isOpen: boolean;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export function QuestionDeleteModal({
  question,
  isOpen,
  onClose,
  onDeleted,
}: QuestionDeleteModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!isOpen || isDeleting) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isDeleting, onClose]);

  if (!isOpen || !question) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await srsApi.deleteQuestion(question.id);
      toast.success("Đã xóa câu hỏi thành công.");
      onDeleted(question.id);
      onClose();
    } catch (err: any) {
      console.error("Lỗi khi xóa câu hỏi ngân hàng:", err);
      if (
        err?.response?.status === 404 ||
        err?.response?.data?.errorCode === "BANK_QUESTION_NOT_FOUND"
      ) {
        toast.success("Câu hỏi này đã được xóa khỏi hệ thống.");
        onDeleted(question.id);
        onClose();
        return;
      }
      const msg = extractApiErrorMessage(
        err,
        "Không thể xóa câu hỏi. Vui lòng thử lại."
      );
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-question-title"
      onClick={() => {
        if (!isDeleting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-900/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3
              id="confirm-delete-question-title"
              className="text-base font-bold text-slate-900 dark:text-white leading-snug"
            >
              Xác nhận xóa câu hỏi?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Câu hỏi sẽ bị gỡ khỏi ngân hàng đề và không thể hoàn tác. Lịch sử
              làm bài của học viên vẫn được giữ nguyên.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 space-y-1">
          {(question.expression || question.meaning) && (
            <p className="font-japanese font-bold text-sm text-slate-900 dark:text-white truncate">
              {question.expression}
              {question.meaning && (
                <span className="font-sans font-medium text-xs text-slate-500 dark:text-slate-400">
                  {" "}
                  ({question.meaning})
                </span>
              )}
            </p>
          )}
          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 font-japanese leading-relaxed">
            {question.question}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-2xs disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang xóa...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa câu hỏi</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
