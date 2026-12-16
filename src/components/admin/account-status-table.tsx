"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, UserCheck, Shield, BookOpen, Clock, MoreVertical, Edit2 } from "lucide-react";
import { AdminUserAccount, AccountFilterState, AccountStatus, UserRole } from "@/types/admin";
import { AccountStatusBadge } from "./account-status-badge";
import { isUsableAvatarUrl } from "@/lib/avatar";
import { cn } from "@/lib/utils";

interface AccountStatusTableProps {
  accounts: AdminUserAccount[];
  filterState: AccountFilterState;
  isLoading?: boolean;
  onFilterChange: (newFilter: Partial<AccountFilterState>) => void;
  onSelectUserForStatusChange: (user: AdminUserAccount) => void;
}

export function AccountStatusTable({
  accounts,
  filterState,
  isLoading = false,
  onFilterChange,
  onSelectUserForStatusChange,
}: AccountStatusTableProps) {
  const router = useRouter();
  const [failedAvatarIds, setFailedAvatarIds] = useState<Set<string>>(() => new Set());

  // Filter accounts
  const filteredAccounts = accounts.filter((acc) => {
    // Search match
    if (filterState.search.trim()) {
      const q = filterState.search.toLowerCase();
      const matchName = acc.name.toLowerCase().includes(q);
      const matchEmail = acc.email.toLowerCase().includes(q);
      const matchId = acc.id.toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchId) return false;
    }

    // Status filter
    if (filterState.status !== "all" && acc.status !== filterState.status) {
      return false;
    }

    // Role filter
    if (filterState.role !== "all" && acc.role !== filterState.role) {
      return false;
    }

    return true;
  });

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case "admin":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/40">
            <Shield className="w-3 h-3 text-purple-600 dark:text-purple-400" />
            Admin
          </span>
        );
      case "curator":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40">
            <BookOpen className="w-3 h-3 text-sky-600 dark:text-sky-400" />
            Biên tập
          </span>
        );
      case "learner":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
            <UserCheck className="w-3 h-3 text-slate-500" />
            Học viên
          </span>
        );
    }
  };

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case "pro":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            VIP PRO
          </span>
        );
      case "basic":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45">
            Cơ bản
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-500 bg-slate-100 dark:bg-slate-800">
            Miễn phí
          </span>
        );
    }
  };

  const statusTabs: { label: string; value: "all" | AccountStatus }[] = [
    { label: "Tất cả", value: "all" },
    { label: "Đang hoạt động", value: "active" },
    { label: "Tạm khóa", value: "suspended" },
    { label: "Đã khóa", value: "banned" },
  ];

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white dark:bg-[#151f2b] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Search input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo tên, email hoặc mã người dùng..."
            value={filterState.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 rounded-xl text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] dark:focus:ring-[#7da78c]/45 dark:focus:border-[#7da78c] transition-all"
          />
        </div>

        {/* Filters Group */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 md:pb-0">
          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100 dark:bg-[#111923] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 shrink-0">
            {statusTabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => onFilterChange({ status: tab.value })}
                className={cn(
                  "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap",
                  filterState.status === tab.value
                    ? "bg-white dark:bg-[#24322b] text-[#5B8267] dark:text-[#c7dccd] dark:border dark:border-[#7da78c]/45 font-bold shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Role Select */}
          <select
            value={filterState.role}
            onChange={(e) => onFilterChange({ role: e.target.value as "all" | UserRole })}
            className="px-3 py-1.5 bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
          >
            <option value="all">Mọi vai trò</option>
            <option value="learner">Học viên</option>
            <option value="curator">Biên tập viên</option>
            <option value="admin">Quản trị viên</option>
          </select>
        </div>
      </div>

      {/* Account Table */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#121a24] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3.5">Người dùng</th>
                <th className="px-4 py-3.5">Vai trò</th>
                <th className="px-4 py-3.5">Gói tài khoản</th>
                <th className="px-4 py-3.5">Hoạt động</th>
                <th className="px-4 py-3.5">Trạng thái tài khoản</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center text-slate-500 dark:text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-7 h-7 border-3 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Đang tải danh sách tài khoản từ máy chủ...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <p className="font-semibold text-slate-700 dark:text-slate-300">
                        Không tìm thấy tài khoản phù hợp
                      </p>
                      <p className="text-xs text-slate-400">
                        Thử điều chỉnh từ khóa tìm kiếm hoặc bộ lọc trạng thái
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => (
                  <tr
                    key={acc.id}
                    onClick={() => router.push(`/admin/users/${acc.id}`)}
                    className="hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group select-none"
                    title="Nhấp để xem hồ sơ và thông tin chi tiết tài khoản"
                  >
                    {/* User info */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {!failedAvatarIds.has(acc.id) && isUsableAvatarUrl(acc.avatarUrl, false) ? (
                          <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 border border-slate-200/80 dark:border-slate-700 shrink-0 group-hover:scale-105 transition-all">
                            <img
                              src={acc.avatarUrl!.trim()}
                              alt={acc.name}
                              className="w-full h-full object-cover"
                              onError={() =>
                                setFailedAvatarIds((prev) => {
                                  const next = new Set(prev);
                                  next.add(acc.id);
                                  return next;
                                })
                              }
                            />
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-center text-sm uppercase shrink-0 group-hover:scale-105 group-hover:bg-[#5B8267]/15 dark:group-hover:bg-[#5B8267]/25 group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-all">
                            {acc.name.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                            {acc.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {acc.email} • <span className="font-mono text-[11px] text-slate-400">{acc.id}</span>
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {getRoleBadge(acc.role)}
                    </td>

                    {/* Tier */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {getTierBadge(acc.tier)}
                    </td>

                    {/* Active Time */}
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{acc.lastActiveAt}</span>
                      </div>
                    </td>

                    {/* Account Status */}
                    <td className="px-4 py-3.5">
                      <AccountStatusBadge status={acc.status} />
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectUserForStatusChange(acc);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267]/10 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45 dark:hover:bg-[#5B8267] dark:hover:text-white transition-all shadow-xs cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Đổi trạng thái</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            Hiển thị {filteredAccounts.length} / {accounts.length} tài khoản
          </span>
          <span className="text-[11px] text-slate-400">
            Hệ thống tự động đồng bộ trạng thái tài khoản
          </span>
        </div>
      </div>
    </div>
  );
}

