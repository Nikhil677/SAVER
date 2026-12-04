import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUserProfileServer } from "@/lib/services/server-data";
import { AdminClient } from "@/components/admin/admin-client";

export default async function AdminPage() {
  if (isSupabaseConfigured()) {
    const { data: profile, error } = await getCurrentUserProfileServer();

    if (error || !profile) {
      redirect("/auth/login?next=/admin");
    }

    if (profile.role !== "admin") {
      redirect("/dashboard?error=admin_required");
    }
  }

  return <AdminClient />;
}
