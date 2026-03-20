import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MAX_SIZE = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();

  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File size must be less than 5MB" }, { status: 400 });
  }

  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Only image uploads are allowed" }, { status: 400 });
  }

  const extension = file.name.split(".").pop() ?? "jpg";
  const filePath = `uploads/${auth.data.user.id}/${crypto.randomUUID()}.${extension}`;

  const uploadResponse = await supabase.storage.from("avatars").upload(filePath, file, {
    upsert: true,
    contentType: file.type,
  });

  if (uploadResponse.error) {
    return NextResponse.json({ error: uploadResponse.error.message }, { status: 500 });
  }

  const publicUrl = supabase.storage.from("avatars").getPublicUrl(filePath).data.publicUrl;

  return NextResponse.json({ data: { path: filePath, url: publicUrl } }, { status: 201 });
}
