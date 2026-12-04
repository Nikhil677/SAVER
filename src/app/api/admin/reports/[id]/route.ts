import { NextResponse } from "next/server";
import { requireAdminServer } from "@/lib/supabase/admin-auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { errorResponse, supabase } = await requireAdminServer();
  if (errorResponse || !supabase) return errorResponse!;

  const { id } = await params;
  const body = await request.json();

  if (
    !body.status ||
    !["open", "reviewed", "resolved", "dismissed"].includes(body.status)
  ) {
    return NextResponse.json(
      { error: "Invalid report status." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("reports")
    .update({
      status: body.status,
      admin_notes: body.admin_notes ?? null,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ report: data });
}
