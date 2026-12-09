import { Boxes, BookOpen, FileText, Settings, ShoppingCart, Truck, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";

const links: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/inventory", label: "Inventory", icon: Boxes },
  { href: "/bills", label: "Bills", icon: FileText },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
  { href: "/purchases", label: "Purchases", icon: ShoppingCart },
  { href: "/reports", label: "Reports", icon: BookOpen },
  { href: "/settings", label: "Configuration", icon: Settings },
];

export function SidebarLinks({ pathname }: { pathname: string }) {
  return (
    <nav className="grid gap-1 px-3">
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={
              active
                ? "flex items-center gap-2 rounded-none bg-sidebar-accent px-3 py-2 text-sm font-medium text-sidebar-accent-foreground"
                : "flex items-center gap-2 rounded-none px-3 py-2 text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            }
          >
            <Icon className="size-4" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
