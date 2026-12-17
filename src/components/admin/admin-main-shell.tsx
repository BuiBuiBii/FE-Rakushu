"use client";

import React from "react";

export function AdminMainShell({ children }: { children: React.ReactNode }) {
  return <div className="w-full px-4 sm:px-6 lg:px-8 py-6">{children}</div>;
}
