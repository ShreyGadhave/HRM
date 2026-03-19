import Link from "next/link";

const navItems = [
  { href: "/", label: "Dashboard" },
  { href: "/employees", label: "Employees" },
  { href: "/leaves", label: "Leaves" },
  { href: "/attendance", label: "Attendance" },
  { href: "/payroll", label: "Payroll" },
  { href: "/recruitment", label: "Recruitment" },
  { href: "/performance", label: "Performance" },
  { href: "/departments", label: "Departments" },
  { href: "/settings", label: "Settings" },
];

export function AppSidebar() {
  return (
    <aside className="border-r p-4 hidden md:block">
      <div className="mb-4 text-lg font-semibold">HRM</div>
      <nav className="space-y-1">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} className="block rounded-md px-2 py-1.5 hover:bg-muted">
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
