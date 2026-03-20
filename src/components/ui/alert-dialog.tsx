"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type AlertDialogProps = React.ComponentProps<typeof Dialog>;

function AlertDialog(props: AlertDialogProps) {
  return <Dialog {...props} />;
}

function AlertDialogTrigger(props: React.ComponentProps<typeof DialogTrigger>) {
  return <DialogTrigger {...props} />;
}

function AlertDialogContent(props: React.ComponentProps<typeof DialogContent>) {
  return <DialogContent showCloseButton={false} {...props} />;
}

function AlertDialogHeader(props: React.ComponentProps<typeof DialogHeader>) {
  return <DialogHeader {...props} />;
}

function AlertDialogFooter(props: React.ComponentProps<typeof DialogFooter>) {
  return <DialogFooter className="sm:justify-end" {...props} />;
}

function AlertDialogTitle(props: React.ComponentProps<typeof DialogTitle>) {
  return <DialogTitle {...props} />;
}

function AlertDialogDescription(props: React.ComponentProps<typeof DialogDescription>) {
  return <DialogDescription {...props} />;
}

function AlertDialogAction({ children, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button type="button" {...props}>
      {children}
    </Button>
  );
}

function AlertDialogCancel({ children, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button type="button" variant="outline" {...props}>
      {children}
    </Button>
  );
}

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};
