import { Store } from "lucide-react";
import { Suspense } from "react";

import { SidebarLinks } from "@/components/layout/sidebar-links";
import { SidebarNav } from "@/components/layout/sidebar-nav";

export function Sidebar() {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground print:hidden">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex size-9 items-center justify-center rounded-none bg-sidebar-primary text-sidebar-primary-foreground">
          <Store className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold tracking-tight">Vyapaar</p>
          <p className="text-xs text-sidebar-foreground/70">Inventory</p>
        </div>
      </div>
      <Suspense fallback={<SidebarLinks pathname="" />}>
        <SidebarNav />
      </Suspense>
    </aside>
  );
}
