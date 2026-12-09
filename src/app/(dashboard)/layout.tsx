import type { ReactNode } from "react";

import { Sidebar } from "@/components/layout/sidebar";
import { QueryProvider } from "@/lib/query-client/provider";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </QueryProvider>
  );
}
