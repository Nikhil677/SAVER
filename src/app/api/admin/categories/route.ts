import { NextResponse } from "next/server";
import { requireAdminServer } from "@/lib/supabase/admin-auth";
import { categorySchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const { errorResponse, supabase } = await requireAdminServer();
  if (errorResponse || !supabase) return errorResponse!;

  const body = await request.json();
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid category payload." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("categories")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      icon: parsed.data.icon || "Package",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ category: data }, { status: 201 });
}
