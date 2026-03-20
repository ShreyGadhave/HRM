"use client";

import Link from "next/link";
import { Settings, UserCircle2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOutAction } from "@/components/layout/actions";
import { getInitials } from "@/lib/utils";

type UserNavProps = {
  user: {
    fullName: string;
    email: string;
    role: string;
    avatarUrl: string | null;
  };
};

function roleLabel(role: string) {
  return role.replaceAll("_", " ");
}

export function UserNav({ user }: UserNavProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" className="h-auto px-2 py-1" aria-label="Open user menu" />}>
        <div className="flex items-center gap-2">
          <Avatar size="sm">
            <AvatarImage src={user.avatarUrl ?? undefined} alt={user.fullName} />
            <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
          </Avatar>
          <div className="hidden text-left md:block">
            <p className="text-sm font-medium leading-none">{user.fullName}</p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        <div className="px-2 py-1.5 text-xs text-muted-foreground">Signed in as</div>
        <div className="px-2 pb-2">
          <p className="text-sm font-medium leading-none">{user.fullName}</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{user.email}</span>
            <Badge variant="outline" className="capitalize text-[10px]">{roleLabel(user.role)}</Badge>
          </div>
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <Link href="/profile" className={buttonVariants({ variant: "link", size: "sm" })}>
            <UserCircle2 className="size-4" />
            My Profile
          </Link>
        </DropdownMenuItem>
        {user.role === "admin" && (
          <DropdownMenuItem>
            <Link href="/settings" className={buttonVariants({ variant: "link", size: "sm" })}>
              <Settings className="size-4" />
              Settings
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <form action={signOutAction} className="w-full">
            <button type="submit" className="w-full text-left">
              Sign Out
            </button>
          </form>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
