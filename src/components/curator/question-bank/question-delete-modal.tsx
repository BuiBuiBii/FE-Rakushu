"use client";

import React, { useState } from "react";
import { AlertTriangle, Trash2, X, Loader2 } from "lucide-react";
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

  if (!isOpen || !question) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await srsApi.deleteQuestion(question.id);
      toast.success("✓ Đã xử lý xóa / hủy kích hoạt câu hỏi thành công");
      onDeleted(question.id);
      onClose();
    } catch (err: any) {
      console.error("Lỗi khi xóa câu hỏi ngân hàng:", err);
      // Nếu câu hỏi vốn đã không còn trong DB hoặc đã bị xóa trước đó (404)
      if (err?.response?.status === 404 || err?.response?.data?.errorCode === "BANK_QUESTION_NOT_FOUND") {
        toast.success("✓ Câu hỏi này đã được xóa khỏi hệ thống.");
        onDeleted(question.id);
        onClose();
        return;
      }
      const msg = extractApiErrorMessage(err, "Không thể xóa câu hỏi. Vui lòng thử lại.");
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Xác nhận xóa câu hỏi
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mã: <span className="font-mono">{question.id.slice(0, 12)}...</span>
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-800 space-y-1">
          <div className="text-xs text-slate-400 uppercase font-semibold">Từ vựng & Câu hỏi</div>
          <div className="font-japanese font-bold text-slate-800 dark:text-slate-100 text-sm">
            {question.expression || "Chưa có từ vựng"} {question.meaning && `(${question.meaning})`}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 italic font-japanese">
            "{question.question}"
          </div>
        </div>

        <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 leading-relaxed space-y-1.5">
          <div className="font-semibold">Cơ chế quản lý câu hỏi & tự động sinh nháp của hệ thống:</div>
          <ul className="list-disc pl-4 space-y-1">
            <li>Nếu câu hỏi <strong>chưa từng được làm</strong> trong bài Quiz nào: sẽ bị xóa vĩnh viễn. Nếu từ này không còn câu hỏi nào khác, AI sẽ tự động sinh câu hỏi nháp mới để Curator duyệt.</li>
            <li>Nếu câu hỏi <strong>đã từng được làm</strong> bởi học viên: sẽ được chuyển sang trạng thái Ẩn (Soft-delete) để bảo toàn lịch sử ôn tập và biểu đồ SRS; đồng thời AI sẽ <strong>ngừng tự động sinh nháp</strong> cho từ này nhằm tránh lặp vô tận.</li>
          </ul>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition-colors disabled:opacity-50"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                Xác nhận xóa
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
