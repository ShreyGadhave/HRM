"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  LayoutDashboard,
  Settings,
  Star,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { UserNav } from "@/components/layout/user-nav";

type Role = "employee" | "admin";

type AppSidebarProps = {
  role: string;
  user: {
    fullName: string;
    email: string;
    role: string;
    avatarUrl: string | null;
  };
};

type Item = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
};

type Group = {
  label: string;
  items: Item[];
};

const groups: Group[] = [
  {
    label: "Main",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["employee", "admin"] }],
  },
  {
    label: "People",
    items: [
      { label: "Employees", href: "/employees", icon: Users, roles: ["admin"] },
      { label: "Departments", href: "/departments", icon: Building2, roles: ["employee", "admin"] },
    ],
  },
  {
    label: "Time Off",
    items: [
      { label: "Attendance", href: "/attendance", icon: Clock, roles: ["employee", "admin"] },
      { label: "Leave Management", href: "/leaves", icon: Calendar, roles: ["admin"] },
      { label: "My Leaves", href: "/leaves/my-leaves", icon: Calendar, roles: ["employee", "admin"] },
    ],
  },
  {
    label: "Compensation",
    items: [
      { label: "Payroll", href: "/payroll", icon: Banknote, roles: ["admin"] },
      { label: "My Payroll", href: "/payroll/my", icon: Banknote, roles: ["employee", "admin"] },
    ],
  },
  {
    label: "Hiring",
    items: [{ label: "Recruitment", href: "/recruitment", icon: Briefcase, roles: ["admin"] }],
  },
  {
    label: "Performance",
    items: [{ label: "Appraisals", href: "/performance", icon: Star, roles: ["admin"] }],
  },
  {
    label: "Admin/Settings",
    items: [{ label: "Settings", href: "/settings", icon: Settings, roles: ["admin"] }],
  },
];

function normalizeRole(role: string): Role {
  if (role === "admin") return role;
  return "employee";
}

function roleLabel(role: string) {
  return role.replaceAll("_", " ");
}

export function AppSidebar({ user, role }: AppSidebarProps) {
  const pathname = usePathname();
  const normalizedRole = normalizeRole(role);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="truncate text-sm font-semibold">
            {process.env.NEXT_PUBLIC_COMPANY_NAME ?? "Your Company"}
          </Link>
          <SidebarTrigger aria-label="Toggle sidebar" />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => {
          const items = group.items.filter((item) => item.roles.includes(normalizedRole));
          if (items.length === 0) return null;

          return (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                    const Icon = item.icon;

                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton isActive={isActive} render={<Link href={item.href} />} tooltip={item.label}>
                          <Icon className="size-4" />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter>
        <div className="rounded-lg border p-2">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Signed in</p>
            <Badge variant="outline" className="capitalize text-[10px]">
              {roleLabel(normalizedRole)}
            </Badge>
          </div>
          <UserNav user={user} />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

