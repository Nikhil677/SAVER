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

  const allowedUpdates: Record<string, string> = {};
  if (
    body.status &&
    ["active", "reserved", "sold", "removed"].includes(body.status)
  ) {
    allowedUpdates.status = body.status;
  }
  if (
    body.verification_status &&
    ["unverified", "pending_review", "verified", "rejected"].includes(
      body.verification_status
    )
  ) {
    allowedUpdates.verification_status = body.verification_status;
  }

  if (Object.keys(allowedUpdates).length === 0) {
    return NextResponse.json(
      { error: "No valid listing moderation fields supplied." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("listings")
    .update(allowedUpdates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ listing: data });
}
