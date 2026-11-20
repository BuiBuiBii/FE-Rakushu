"use client";

import React from "react";
import { ProcessingLogsWorkspace } from "@/components/curator/processing-logs/processing-logs-workspace";

export default function CuratorProcessingLogsPage() {
  return (
    <ProcessingLogsWorkspace
      portalHref="/curator/videos"
      portalLabel="Curator"
    />
  );
}
