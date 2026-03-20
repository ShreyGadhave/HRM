"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Banknote, Calendar, Clock, LayoutDashboard, Users } from "lucide-react";

type Role = "employee" | "admin";

type MobileBottomNavProps = {
  role: string;
};

function normalizeRole(role: string): Role {
  if (role === "admin") return role;
  return "employee";
}

export function MobileBottomNav({ role }: MobileBottomNavProps) {
  const pathname = usePathname();
  const normalized = normalizeRole(role);

  const items =
    normalized === "employee"
      ? [
          { href: "/", label: "Home", icon: LayoutDashboard },
          { href: "/attendance", label: "Attendance", icon: Clock },
          { href: "/leaves/my", label: "Leaves", icon: Calendar },
          { href: "/payroll/my", label: "Payroll", icon: Banknote },
          { href: "/employees", label: "Profile", icon: Users },
        ]
      : [
          { href: "/", label: "Home", icon: LayoutDashboard },
          { href: "/employees", label: "People", icon: Users },
          { href: "/attendance", label: "Attendance", icon: Clock },
          { href: "/leaves", label: "Leaves", icon: Calendar },
          { href: "/payroll", label: "Payroll", icon: Banknote },
        ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur md:hidden" aria-label="Mobile navigation">
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2 text-[11px] ${isActive ? "text-foreground" : "text-muted-foreground"}`}
                aria-label={item.label}
              >
                <Icon className="size-4" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
