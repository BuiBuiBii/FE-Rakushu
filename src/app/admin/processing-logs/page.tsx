"use client";

import React from "react";
import { ProcessingLogsWorkspace } from "@/components/curator/processing-logs/processing-logs-workspace";

export default function AdminProcessingLogsPage() {
  return (
    <ProcessingLogsWorkspace
      portalHref="/admin"
      portalLabel="Admin"
    />
  );
}
