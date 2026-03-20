"use client";

import { useMemo, useRef, useState } from "react";
import { Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { createClient } from "@/lib/supabase/client";
import { getInitials } from "@/lib/utils";

type AvatarUploadProps = {
  value?: string;
  fullName?: string;
  onUpload?: (url: string) => void;
  onChange?: (value: string) => void;
  size?: "sm" | "default" | "lg";
};

export function AvatarUpload({ value, fullName = "Avatar", onUpload, onChange, size = "lg" }: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const supabase = useMemo(() => createClient(), []);

  const handleUpload = async (file?: File) => {
    if (!file) {
      return;
    }

    setIsUploading(true);
    setProgress(10);
    const extension = file.name.split(".").pop() ?? "jpg";
    const path = `employees/${crypto.randomUUID()}.${extension}`;
    setProgress(35);

    const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, {
      cacheControl: "3600",
      upsert: true,
    });

    if (uploadError) {
      setIsUploading(false);
      setProgress(0);
      toast.error(uploadError.message);
      return;
    }

    setProgress(80);
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    onUpload?.(data.publicUrl);
    onChange?.(data.publicUrl);
    setProgress(100);
    setIsUploading(false);
    toast.success("Avatar uploaded successfully");
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-full ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Upload avatar"
        >
          <Avatar size={size}>
            <AvatarImage src={value} alt={fullName} />
            <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
          </Avatar>
        </button>

        <div className="space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void handleUpload(event.target.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
          <Button type="button" variant="outline" disabled={isUploading} onClick={() => inputRef.current?.click()}>
            {isUploading ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
            {isUploading ? "Uploading..." : "Upload Avatar"}
          </Button>
        </div>
      </div>
      {isUploading ? <Progress value={progress} /> : null}
    </div>
  );
}
