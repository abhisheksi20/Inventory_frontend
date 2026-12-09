"use client";

import { usePathname } from "next/navigation";

import { SidebarLinks } from "@/components/layout/sidebar-links";

export function SidebarNav() {
  return <SidebarLinks pathname={usePathname()} />;
}
