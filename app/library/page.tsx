"use client";

import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { TextbookLibrary } from "@/components/TextbookLibrary";

export default function LibraryPage() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen bg-muted/40">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      <div className="flex min-h-0 flex-1 flex-col">
        <TopBar title="My Library" />
        <main className="flex-1 overflow-y-auto px-6 py-8">
          <TextbookLibrary />
        </main>
      </div>
    </div>
  );
}
