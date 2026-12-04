import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function requireAdminServer() {
  if (!isSupabaseConfigured()) {
    return {
      errorResponse: NextResponse.json(
        { error: "Supabase backend is not configured." },
        { status: 503 }
      ),
      supabase: null,
      userId: null,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
      supabase: null,
      userId: null,
    };
  }

  const { data: profile, error: profError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profError || profile?.role !== "admin") {
    return {
      errorResponse: NextResponse.json(
        { error: "Forbidden: Administrator role required." },
        { status: 403 }
      ),
      supabase: null,
      userId: null,
    };
  }

  return {
    errorResponse: null,
    supabase,
    userId: user.id,
  };
}
