"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  fetchUnreadNotificationsAction,
  markAllNotificationsReadAction,
  type NotificationItem,
} from "@/components/layout/actions";
import { createClient } from "@/lib/supabase/client";

type NotificationsBellProps = {
  userId: string;
};

function typeVariant(type: NotificationItem["type"]): "default" | "secondary" | "outline" | "destructive" {
  if (type === "success") return "secondary";
  if (type === "error") return "destructive";
  if (type === "warning") return "outline";
  return "default";
}

export function NotificationsBell({ userId }: NotificationsBellProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [isPending, startTransition] = useTransition();

  const unreadCount = useMemo(() => items.filter((item) => !item.is_read).length, [items]);

  const refresh = () => {
    startTransition(() => {
      void fetchUnreadNotificationsAction(5).then((data) => setItems(data));
    });
  };

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          refresh();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  const markAllRead = () => {
    startTransition(() => {
      void markAllNotificationsReadAction().then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not mark notifications");
          return;
        }
        toast.success("Marked all notifications as read");
        refresh();
      });
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Open notifications" />}>
        <span className="relative inline-flex">
          <Bell className="size-4" />
          {unreadCount > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">
              {unreadCount}
            </span>
          ) : null}
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-2 py-1">
          <p className="text-sm font-medium">Unread Notifications</p>
          <Button variant="ghost" size="sm" disabled={isPending || unreadCount === 0} onClick={markAllRead}>
            Mark all read
          </Button>
        </div>
        <DropdownMenuSeparator />

        {items.length === 0 ? (
          <div className="px-2 py-4 text-sm text-muted-foreground">No unread notifications.</div>
        ) : (
          items.map((item) => (
            <DropdownMenuItem key={item.id}>
              <div className="w-full space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{item.title}</p>
                  <Badge variant={typeVariant(item.type)} className="capitalize text-[10px]">
                    {item.type}
                  </Badge>
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">{item.message}</p>
                {item.link ? (
                  <Link href={item.link} className={buttonVariants({ variant: "link", size: "sm" })}>
                    Open
                  </Link>
                ) : null}
              </div>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
