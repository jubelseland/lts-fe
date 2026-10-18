import React from "react";

// Folder _components di dalam rute [domain] untuk komponen privat milik portal tenant
export function TenantHeaderBadge({ title }: { title: string }) {
  return (
    <div className="inline-flex items-center space-x-1 bg-sky-50 px-2 py-0.5 rounded border border-sky-100 text-sky-700 text-[11px] font-semibold">
      <span>⚽ {title}</span>
    </div>
  );
}
