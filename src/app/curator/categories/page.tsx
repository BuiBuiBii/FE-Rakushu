"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import type { CategoryMetrics, CategoryFilterState, ContentCategory, ProcessingPolicy } from "@/types/curator";
import { PolicyConfigDrawer } from "@/components/curator/policy-config-drawer";

/** Floating toast notification */
const Toast: React.FC<{ message: string; onDone: () => void }> = ({ message, onDone }) => {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className="fixed bottom-6 right-6 z-[60] flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg bg-[#5B8267] text-white text-sm font-medium animate-fade-in-up">
      <span>✓</span> {message}
      <style>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up { animation: fade-in-up 0.2s ease-out; }
      `}</style>
    </div>
  );
};

/** Simple KPI card */
const KpiCard: React.FC<{ title: string; value: string | number; subtitle?: string }> = ({ title, value, subtitle }) => (
  <div className="rounded-lg bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-start transition-all hover:border-[#5B8267]/40">
    <span className="text-xs text-slate-500 dark:text-slate-400 mb-1">{title}</span>
    <span className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">{value}</span>
    {subtitle && <span className="text-[11px] text-slate-400 mt-1">{subtitle}</span>}
  </div>
);

/** Skeleton for KPI loading */
const SkeletonKpi: React.FC = () => (
  <div className="rounded-lg bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 animate-pulse space-y-2">
    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
    <div className="h-7 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
  </div>
);

type CategoryItem = ContentCategory & { status: "active" | "draft" };

// Mock policies data
const mockPolicies: ProcessingPolicy[] = [
  {
    id: "p1",
    name: "Anime Slang Whisper Pipeline",
    categoryId: "c1",
    asrConfig: { modelType: "whisper-large-v3", temperature: 0.2, initialPrompt: "", noSpeechThreshold: 0.1, language: "ja" },
    nlpConfig: { engine: "ginza-electra", splitMode: "C", includeFurigana: true, enableRomaji: false },
    slangSensitivity: "high",
    targetProficiency: "all",
    isDefault: true,
    status: "active",
  },
  {
    id: "p2",
    name: "NHK Formal Keigo Policy",
    categoryId: "c2",
    asrConfig: { modelType: "whisper-medium", temperature: 0.1, initialPrompt: "", noSpeechThreshold: 0.05, language: "ja" },
    nlpConfig: { engine: "sudachi-py", splitMode: "B", includeFurigana: false, enableRomaji: true },
    slangSensitivity: "low",
    targetProficiency: "N2",
    isDefault: false,
    status: "active",
  },
  {
    id: "p3",
    name: "Casual Vlog Pipeline",
    categoryId: "c3",
    asrConfig: { modelType: "faster-whisper-japanese", temperature: 0.3, initialPrompt: "", noSpeechThreshold: 0.2, language: "ja" },
    nlpConfig: { engine: "ginza-electra", splitMode: "A", includeFurigana: false, enableRomaji: true },
    slangSensitivity: "medium",
    targetProficiency: "N5",
    isDefault: false,
    status: "draft",
  },
  {
    id: "p4",
    name: "Business Conversation Engine",
    categoryId: "c4",
    asrConfig: { modelType: "whisper-large-v3", temperature: 0.15, initialPrompt: "", noSpeechThreshold: 0.08, language: "ja" },
    nlpConfig: { engine: "sudachi-py", splitMode: "C", includeFurigana: true, enableRomaji: false },
    slangSensitivity: "low",
    targetProficiency: "N1",
    isDefault: false,
    status: "active",
  },
];

/** Category Grid */
const CategoriesGrid: React.FC<{
  categories: CategoryItem[];
  onEdit: (cat: CategoryItem) => void;
  onDelete: (id: string) => void;
}> = ({ categories, onEdit, onDelete }) => {
  if (categories.length === 0) {
    return (
      <div className="col-span-full text-center text-slate-500 dark:text-slate-400 py-8">
        Không có thể loại nào phù hợp với bộ lọc.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {categories.map((cat) => (
        <div
          key={cat.id}
          className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-lg p-4 shadow hover:shadow-lg transition"
        >
          <div className="flex items-center space-x-3 mb-2">
            <span className="text-2xl" role="img" aria-label="icon">
              {cat.icon}
            </span>
            <div>
              <h3 className="font-medium text-gray-800 dark:text-gray-200">{cat.nameJa}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{cat.nameVi}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-2 py-0.5 text-xs rounded" style={{ backgroundColor: cat.badgeColor, color: "white" }}>
              {cat.code}
            </span>
            <span className="text-xs text-gray-600 dark:text-gray-300">{cat.description}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400 mb-3">
            <div>Videos: {cat.totalVideosCount}</div>
            <div>Policies: {cat.activePoliciesCount}</div>
          </div>
          <div className="flex justify-between items-center">
            <button
              onClick={() => onEdit(cat)}
              className="text-[#5B8267] hover:underline text-sm"
            >
              Chỉnh sửa
            </button>
            <button
              onClick={() => onDelete(cat.id)}
              className="text-red-600 hover:underline text-sm"
            >
              Xóa
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

/** Category Modal */
const CategoryModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<CategoryItem, "id" | "createdAt" | "updatedAt">) => void;
  initialData: CategoryItem | null;
}> = ({ isOpen, onClose, onSubmit, initialData }) => {
  const [code, setCode] = useState(initialData?.code || "");
  const [nameJa, setNameJa] = useState(initialData?.nameJa || "");
  const [nameVi, setNameVi] = useState(initialData?.nameVi || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [badgeColor, setBadgeColor] = useState(initialData?.badgeColor || "#5B8267");
  const [icon, setIcon] = useState(initialData?.icon || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !nameJa || !nameVi) {
      alert("Mã, tên JA và tên VI là bắt buộc.");
      return;
    }
    onSubmit({
      code,
      nameJa,
      nameVi,
      description,
      badgeColor,
      icon,
      activePoliciesCount: initialData?.activePoliciesCount ?? 0,
      totalVideosCount: initialData?.totalVideosCount ?? 0,
      status: initialData?.status ?? "active",
    });
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 backdrop-blur-sm z-50">
      <div className="bg-white dark:bg-[#151f28] rounded-lg w-full max-w-md p-6 shadow-xl">
        <h2 className="text-lg font-medium mb-4">
          {initialData ? "Chỉnh sửa Thể loại" : "Thêm Thể loại mới"}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            placeholder="Mã (slug)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded border p-2 text-sm dark:bg-gray-800"
          />
          <input
            type="text"
            placeholder="Tên Nhật (JA)"
            value={nameJa}
            onChange={(e) => setNameJa(e.target.value)}
            className="w-full rounded border p-2 text-sm dark:bg-gray-800"
          />
          <input
            type="text"
            placeholder="Tên Việt (VI)"
            value={nameVi}
            onChange={(e) => setNameVi(e.target.value)}
            className="w-full rounded border p-2 text-sm dark:bg-gray-800"
          />
          <textarea
            placeholder="Mô tả"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded border p-2 text-sm dark:bg-gray-800"
          />
          <input
            type="color"
            value={badgeColor}
            onChange={(e) => setBadgeColor(e.target.value)}
            className="w-12 h-8 p-0 border-none"
          />
          <input
            type="text"
            placeholder="Icon (emoji)"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className="w-full rounded border p-2 text-sm dark:bg-gray-800"
          />
          <div className="flex justify-end space-x-2 mt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 rounded">
              Hủy
            </button>
            <button type="submit" className="px-4 py-2 text-sm bg-[#5B8267] text-white rounded">
              Lưu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Policies Table Component
const PoliciesTable: React.FC<{
  policies: ProcessingPolicy[];
  categories: ContentCategory[];
  onEdit: (policy: ProcessingPolicy) => void;
  onDuplicate: (policy: ProcessingPolicy) => void;
  onDelete: (id: string) => void;
}> = ({ policies, categories, onEdit, onDuplicate, onDelete }) => {
  if (policies.length === 0) {
    return (
      <div className="col-span-full text-center text-slate-500 dark:text-slate-400 py-8">
        Không có chính sách nào phù hợp với bộ lọc.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
      <table className="min-w-full bg-white dark:bg-[#151f28] text-sm">
        <thead className="bg-slate-100 dark:bg-[#0e161e]">
          <tr>
            <th className="p-2 text-left font-medium">Tên chính sách</th>
            <th className="p-2 text-left font-medium">Thể loại áp dụng</th>
            <th className="p-2 text-left font-medium">ASR Engine</th>
            <th className="p-2 text-left font-medium">Tokenizer</th>
            <th className="p-2 text-left font-medium">Slang Sensitivity</th>
            <th className="p-2 text-left font-medium">JLPT Target</th>
            <th className="p-2 text-left font-medium">Trạng thái</th>
            <th className="p-2 text-center font-medium">Hành động</th>
          </tr>
        </thead>
        <tbody>
          {policies.map((p) => {
            const cat = categories.find((c) => c.id === p.categoryId);
            return (
              <tr key={p.id} className="border-t border-slate-200 dark:border-slate-700">
                <td className="p-2 flex items-center gap-2">
                  {p.name}
                  {p.isDefault && (
                    <span className="px-1.5 py-0.5 text-xs bg-[#5B8267]/15 text-[#5B8267] rounded border border-[#5B8267]/30">
                      Default
                    </span>
                  )}
                </td>
                <td className="p-2">
                  {cat ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded" style={{ backgroundColor: cat.badgeColor, color: "white" }}>
                      {cat.code}
                    </span>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="p-2">
                  <div>{p.asrConfig.modelType}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Temp: {p.asrConfig.temperature}</div>
                </td>
                <td className="p-2">
                  <div>{p.nlpConfig.engine} ({p.nlpConfig.splitMode})</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {p.nlpConfig.includeFurigana ? "Furigana" : ""} {p.nlpConfig.enableRomaji ? "Romaji" : ""}
                  </div>
                </td>
                <td className="p-2">
                  <span className="px-2 py-0.5 text-xs rounded" style={{ backgroundColor: "#5B8267", color: "white" }}>{p.slangSensitivity}</span>
                </td>
                <td className="p-2">
                  <span className="px-2 py-0.5 text-xs rounded" style={{ backgroundColor: "#8a2be2", color: "white" }}>{p.targetProficiency}</span>
                </td>
                <td className="p-2">
                  <span className={`px-2 py-0.5 text-xs rounded ${p.status === "active" ? "bg-green-600" : p.status === "draft" ? "bg-yellow-600" : "bg-gray-600"}`} style={{ color: "white" }}>{p.status}</span>
                </td>
                <td className="p-2 text-center">
                  <button onClick={() => onEdit(p)} className="text-[#5B8267] hover:underline text-sm mr-2">Cấu hình</button>
                  <button onClick={() => onDuplicate(p)} className="text-[#5B8267] hover:underline text-sm mr-2">Nhân bản</button>
                  <button onClick={() => onDelete(p.id)} className="text-red-600 hover:underline text-sm">Xóa</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

/** Main content component */
function CategoriesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const tabParam = searchParams?.get("tab");
  const [activeTab, setActiveTab] = useState<"categories" | "policies">(
    tabParam === "policies" ? "policies" : "categories"
  );

  // Sync tab to URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    params.set("tab", activeTab);
    router.replace(`${pathname}?${params.toString()}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Loading simulation for metrics
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<CategoryMetrics | null>(null);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => setToastMsg(msg);

  // Filter state
  const [filter, setFilter] = useState<CategoryFilterState>({
    searchQuery: "",
    status: "all",
  });

  // Category data (mock)
  type CategoryItem = ContentCategory & { status: "active" | "draft" };
  const [categories, setCategories] = useState<CategoryItem[]>([
    {
      id: "c1",
      code: "anime",
      nameJa: "アニメ",
      nameVi: "Anime",
      description: "Anime series and movies",
      badgeColor: "#ff8c00",
      icon: "🎬",
      activePoliciesCount: 2,
      totalVideosCount: 30,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "active",
    },
    {
      id: "c2",
      code: "news",
      nameJa: "ニュース",
      nameVi: "Tin tức",
      description: "NHK News and other broadcasts",
      badgeColor: "#1e90ff",
      icon: "📺",
      activePoliciesCount: 1,
      totalVideosCount: 22,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "active",
    },
    {
      id: "c3",
      code: "vlog",
      nameJa: "ビデオブログ",
      nameVi: "Vlog",
      description: "Daily vlog style videos",
      badgeColor: "#32cd32",
      icon: "📹",
      activePoliciesCount: 0,
      totalVideosCount: 15,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "draft",
    },
    {
      id: "c4",
      code: "business",
      nameJa: "ビジネス",
      nameVi: "Kinh doanh",
      description: "Keigo business communication",
      badgeColor: "#8a2be2",
      icon: "💼",
      activePoliciesCount: 3,
      totalVideosCount: 45,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "active",
    },
    {
      id: "c5",
      code: "culture",
      nameJa: "文化",
      nameVi: "Văn hoá",
      description: "Cultural documentaries and talks",
      badgeColor: "#ff1493",
      icon: "🏯",
      activePoliciesCount: 1,
      totalVideosCount: 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "draft",
    },
  ]);

  // Modal handling
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);

  const openAddModal = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };
  const openEditModal = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setIsModalOpen(true);
  };
  const closeModal = () => setIsModalOpen(false);

  const handleModalSubmit = (data: Omit<CategoryItem, "id" | "createdAt" | "updatedAt">) => {
    if (editingCategory) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === editingCategory.id ? { ...c, ...data, updatedAt: new Date().toISOString() } : c
        )
      );
      showToast(`Đã cập nhật thể loại "${data.nameVi}"`);
    } else {
      const newCat: CategoryItem = {
        id: `c${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...data,
        status: "active",
      };
      setCategories((prev) => [...prev, newCat]);
      showToast(`Đã thêm thể loại "${data.nameVi}"`);
    }
    closeModal();
  };

  const handleDelete = (id: string) => {
    const cat = categories.find((c) => c.id === id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (cat) showToast(`Đã xóa thể loại "${cat.nameVi}"`);
  };

  // Filter categories
  const filteredCategories = categories.filter((c) => {
    const q = filter.searchQuery.toLowerCase();
    const matchesQuery =
      c.code.includes(q) || c.nameJa.includes(q) || c.nameVi.toLowerCase().includes(q);
    const matchesStatus = filter.status === "all" || c.status === filter.status;
    return matchesQuery && matchesStatus;
  });

  // Policy state & handlers
  const [policies, setPolicies] = useState<ProcessingPolicy[]>(mockPolicies);

  // Policy drawer state
  const [editingPolicy, setEditingPolicy] = useState<ProcessingPolicy | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleEditPolicy = (policy: ProcessingPolicy) => {
    setEditingPolicy(policy);
    setIsDrawerOpen(true);
  };

  const handleDrawerSave = (updated: ProcessingPolicy, _mappings: import("@/types/curator").PolicyKnowledgeMapping[]) => {
    // _mappings can be persisted to a backend later; for now we only update the policy in state
    setPolicies((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setIsDrawerOpen(false);
    setEditingPolicy(null);
    showToast(`Đã lưu cấu hình chính sách "${updated.name}"`);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
    setEditingPolicy(null);
  };

  const handleDuplicatePolicy = (policy: ProcessingPolicy) => {
    const cloned: ProcessingPolicy = {
      ...policy,
      id: `p${Date.now()}`,
      name: `${policy.name} (Bản sao)`,
      isDefault: false,
      status: "draft",
    };
    setPolicies((prev) => [...prev, cloned]);
    showToast(`Đã nhân bản chính sách "${policy.name}"`);
  };

  const handleDeletePolicy = (id: string) => {
    const pol = policies.find((p) => p.id === id);
    setPolicies((prev) => prev.filter((p) => p.id !== id));
    if (pol) showToast(`Đã xóa chính sách "${pol.name}"`);
  };

  // Filter policies
  const filteredPolicies = policies.filter((p) => {
    const q = filter.searchQuery.toLowerCase();
    const matchesQuery =
      p.name.toLowerCase().includes(q) ||
      p.asrConfig.modelType.toLowerCase().includes(q) ||
      p.nlpConfig.engine.toLowerCase().includes(q);
    const matchesStatus = filter.status === "all" || p.status === filter.status;
    return matchesQuery && matchesStatus;
  });

  // Simulate metrics fetch
  useEffect(() => {
    const timer = setTimeout(() => {
      setMetrics({ totalVideos: 142, activePolicies: policies.filter(p => p.status === "active").length, pendingVideos: 0 });
      setLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [policies]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilter({ ...filter, searchQuery: e.target.value });
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilter({ ...filter, status: e.target.value as any });
  };

  const actionLabel = activeTab === "categories" ? "+ Thêm thể loại mới" : "+ Tạo chính sách AI";

  const handleMainAction = () => {
    if (activeTab === "categories") {
      openAddModal();
    } else {
      const newPolicy: ProcessingPolicy = {
        id: `p${Date.now()}`,
        name: `Chính sách AI #${policies.length + 1}`,
        categoryId: categories[0]?.id || "c1",
        asrConfig: {
          modelType: "whisper-large-v3",
          temperature: 0.2,
          initialPrompt: "",
          noSpeechThreshold: 0.1,
          language: "ja",
        },
        nlpConfig: {
          engine: "ginza-electra",
          splitMode: "C",
          includeFurigana: true,
          enableRomaji: false,
        },
        slangSensitivity: "medium",
        targetProficiency: "all",
        isDefault: false,
        status: "draft",
      };
      setPolicies((prev) => [...prev, newPolicy]);
    }
  };

  return (
    <div className="p-6 space-y-6 bg-slate-50 dark:bg-[#0e161e] min-h-screen text-slate-800 dark:text-slate-100">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          Quản lý Thể loại &amp; Chính sách AI
          <span className="text-xs px-2 py-0.5 rounded font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
            Pipeline Hub
          </span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Định hình danh mục nội dung và thiết lập thông số mô hình Whisper &amp; GiNZA cho từng thể loại
        </p>
      </div>

      {/* Tab navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6">
        <button
          className={`pb-3 text-sm font-medium transition-colors relative ${
            activeTab === "categories"
              ? "text-[#5B8267] font-semibold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
          onClick={() => setActiveTab("categories")}
        >
          Thể loại nội dung (Categories)
          {activeTab === "categories" && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />}
        </button>
        <button
          className={`pb-3 text-sm font-medium transition-colors relative ${
            activeTab === "policies"
              ? "text-[#5B8267] font-semibold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
          onClick={() => setActiveTab("policies")}
        >
          Chính sách xử lý AI (Processing Policies)
          {activeTab === "policies" && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />}
        </button>
      </div>

      {/* Summary KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {loading || !metrics ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonKpi key={i} />)
        ) : (
          <>
            <KpiCard title="Tổng thể loại khả dụng" value={8} subtitle="Anime, News, Vlog, …" />
            <KpiCard title="Chính sách AI đang chạy" value={metrics.activePolicies} subtitle="Áp dụng Whisper &amp; GiNZA" />
            <KpiCard title="Model ASR mặc định" value="whisper-large-v3" subtitle="Japanese" />
            <KpiCard title="Video đã liên kết" value={metrics.totalVideos} subtitle="đã gắn policy xử lý" />
          </>
        )}
      </div>

      {/* Filter & Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#151f28] p-3 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder={activeTab === "categories" ? "Tìm theo mã, tên thể loại..." : "Tìm theo tên chính sách, engine..."}
            value={filter.searchQuery}
            onChange={handleSearchChange}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs focus:ring-1 focus:ring-[#5B8267] outline-none"
          />
          <select
            value={filter.status}
            onChange={handleStatusChange}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs focus:ring-1 focus:ring-[#5B8267] outline-none"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động (Active)</option>
            <option value="draft">Bản nháp (Draft)</option>
          </select>
        </div>
        <button
          className="bg-[#5B8267] hover:bg-[#4a6b54] text-white rounded-md px-3.5 py-1.5 text-xs font-semibold shadow-sm transition-colors"
          onClick={handleMainAction}
        >
          {actionLabel}
        </button>
      </div>

      {/* Content area */}
      {activeTab === "categories" ? (
        <CategoriesGrid categories={filteredCategories} onEdit={openEditModal} onDelete={handleDelete} />
      ) : (
        <PoliciesTable
          policies={filteredPolicies}
          categories={categories}
          onEdit={handleEditPolicy}
          onDuplicate={handleDuplicatePolicy}
          onDelete={handleDeletePolicy}
        />
      )}

      {/* Category modal */}
      {isModalOpen && (
        <CategoryModal isOpen={isModalOpen} onClose={closeModal} onSubmit={handleModalSubmit} initialData={editingCategory} />
      )}

      {/* Policy config drawer */}
      {isDrawerOpen && (
        <PolicyConfigDrawer
          policy={editingPolicy}
          categories={categories}
          onClose={handleDrawerClose}
          onSave={handleDrawerSave}
        />
      )}

      {/* Toast notification */}
      {toastMsg && <Toast message={toastMsg} onDone={() => setToastMsg(null)} />}
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<div className="p-6 space-y-4 animate-pulse"><div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/4" /> <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded" /></div>}>
      <CategoriesContent />
    </Suspense>
  );
}
