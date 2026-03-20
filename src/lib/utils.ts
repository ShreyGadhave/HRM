import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(value: string | Date, locale = "en-IN") {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatCurrency(amount: number, currency = "INR", locale = "en-IN") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function getInitials(value: string) {
  return value
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function getStatusColor(status: string) {
  const normalized = status.toLowerCase();

  if (["active", "approved", "present"].includes(normalized)) {
    return "bg-green-100 text-green-800";
  }
  if (["pending", "on_leave", "late"].includes(normalized)) {
    return "bg-yellow-100 text-yellow-800";
  }
  if (["terminated", "rejected", "absent"].includes(normalized)) {
    return "bg-red-100 text-red-800";
  }
  if (["inactive", "draft", "closed"].includes(normalized)) {
    return "bg-gray-100 text-gray-800";
  }
  if (normalized === "full_time") return "bg-blue-100 text-blue-800";
  if (normalized === "contract") return "bg-orange-100 text-orange-800";
  if (normalized === "intern") return "bg-purple-100 text-purple-800";

  return "bg-muted text-muted-foreground";
}
