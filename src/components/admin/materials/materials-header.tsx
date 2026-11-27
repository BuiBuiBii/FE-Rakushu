"use client";

import React from "react";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";

export function MaterialsHeader() {
  return (
    <div className="pt-1 pb-1">
      <AdminBreadcrumb
        items={[
          { label: "Kho học liệu", href: "/admin/materials" },
          { label: "Thống kê & Phân tích" },
        ]}
      />
    </div>
  );
}
