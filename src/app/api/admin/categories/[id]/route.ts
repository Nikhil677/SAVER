import { NextResponse } from "next/server";
import { requireAdminServer } from "@/lib/supabase/admin-auth";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { errorResponse, supabase } = await requireAdminServer();
  if (errorResponse || !supabase) return errorResponse!;

  const { id } = await params;

  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ deleted: true });
}
