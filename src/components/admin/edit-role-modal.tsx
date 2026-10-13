"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, ShieldCheck, Loader2, AlertCircle, Edit3 } from "lucide-react";
import { RoleItemResponse } from "@/types/admin";
import { adminApi } from "@/api";
import { cn } from "@/lib/utils";

interface EditRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function EditRoleModal({ isOpen, onClose, onSuccess }: EditRoleModalProps) {
  const [mounted, setMounted] = useState<boolean>(false);
  const [roles, setRoles] = useState<RoleItemResponse[]>([]);
  const [selectedRole, setSelectedRole] = useState<RoleItemResponse | null>(null);

  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchRoles = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const data = await adminApi.getRoles();
      if (Array.isArray(data) && data.length > 0) {
        setRoles(data);
        setSelectedRole((prev) => {
          if (prev) {
            const found = data.find((r) => r.id === prev.id);
            if (found) return found;
          }
          return data[0];
        });
      }
    } catch (err: any) {
      console.error("Lỗi tải danh sách vai trò:", err);
      setErrorMessage("Không thể tải danh sách vai trò hệ thống.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRoles();
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedRole) {
      setName(selectedRole.name || "");
      setDescription(selectedRole.description || "");
      setIsActive(selectedRole.isActive ?? true);
      setErrorMessage(null);
    }
  }, [selectedRole]);

  if (!isOpen || !mounted) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage("Tên vai trò không được để trống.");
      return;
    }

    try {
      setIsSubmitting(true);
      await adminApi.updateRole(selectedRole.id, {
        name: name.trim(),
        description: description.trim(),
        isActive,
      });

      onSuccess(`Đã cập nhật vai trò "${name.trim()}" thành công!`);
      await fetchRoles();
    } catch (err: any) {
      console.error("Lỗi cập nhật vai trò:", err);
      const serverMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        "Không thể cập nhật thông tin vai trò.";
      setErrorMessage(serverMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={() => !isSubmitting && onClose()}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 overflow-hidden z-10 animate-scaleUp">
        {/* Close Button */}
        <button
          type="button"
          onClick={() => !isSubmitting && onClose()}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5 mb-6">
          <div className="p-3 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Quản lý vai trò (Roles)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Xem và tùy chỉnh tên, mô tả và trạng thái hoạt động của các vai trò trong hệ thống
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-400 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#5B8267]" />
            <p className="text-sm text-slate-500">Đang tải danh sách vai trò...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left Column: Role List */}
            <div className="md:col-span-5 space-y-2 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800 pb-4 md:pb-0 md:pr-4">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
                Danh sách vai trò
              </label>
              <div className="space-y-1.5">
                {roles.map((r) => {
                  const isSelected = selectedRole?.id === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRole(r)}
                      className={cn(
                        "w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2",
                        isSelected
                          ? "bg-[#5B8267]/10 border-[#5B8267] text-[#5B8267] dark:bg-emerald-950/30 dark:border-emerald-700 dark:text-emerald-400"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{r.name || r.code}</p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate font-mono">
                          {r.code}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "w-2 h-2 rounded-full shrink-0",
                          r.isActive !== false ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
                        )}
                        title={r.isActive !== false ? "Đang hoạt động" : "Tắt"}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Edit Role Form */}
            <div className="md:col-span-7">
              {selectedRole ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Mã vai trò (Code)
                    </label>
                    <input
                      type="text"
                      disabled
                      value={selectedRole.code || ""}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-500 text-sm font-mono cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Tên hiển thị <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Quản trị viên hệ thống"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={isSubmitting}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8267] dark:focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Mô tả vai trò
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Mô tả quyền hạn và trách nhiệm của vai trò..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      disabled={isSubmitting}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8267] dark:focus:ring-emerald-500 transition-all placeholder:text-slate-400 resize-none"
                    />
                  </div>

                  {/* Active Toggle */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-white">
                        Trạng thái kích hoạt (isActive)
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Cho phép gán và sử dụng vai trò này trên hệ thống
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        disabled={isSubmitting}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-[#5B8267]"></div>
                    </label>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-3 pt-3">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#5B8267] hover:bg-[#496B53] text-white shadow-sm hover:shadow-md transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang lưu...</span>
                        </>
                      ) : (
                        <>
                          <Edit3 className="w-4 h-4" />
                          <span>Lưu vai trò</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-center py-10 text-slate-400 text-sm">
                  Chọn một vai trò từ danh sách bên trái để chỉnh sửa
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
