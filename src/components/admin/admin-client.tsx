"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  FolderPlus,
  Package,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatDate } from "@/lib/utils/format";

export function AdminClient() {
  const {
    isSupabaseMode,
    user,
    profiles,
    listings,
    categories,
    reports,
    transactions,
    adminUpdateListing,
    adminUpdateReport,
    adminCreateCategory,
    adminDeleteCategory,
  } = useApp();

  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <ShieldCheck className="mx-auto h-10 w-10 text-destructive" />
        <h1 className="text-2xl font-bold">Administrator Access Required</h1>
        <p className="text-sm text-muted-foreground">
          {isSupabaseMode
            ? "Your account does not have administrator privileges."
            : "In Demo Mode, sign in using the 'Demo Admin' button on the Login page to inspect moderation controls."}
        </p>
        <div className="flex justify-center gap-3">
          <Button asChild>
            <Link href="/auth/login?next=/admin">Go to Login</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard">User Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const activeListings = listings.filter((l) => l.status === "active");
  const soldListings = listings.filter((l) => l.status === "sold");
  const openReports = reports.filter((r) => r.status === "open");
  const completedTx = transactions.filter((t) => t.status === "completed");

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const slug =
      catSlug.trim() ||
      catName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    const res = await adminCreateCategory({
      name: catName,
      slug,
      description: catDesc,
    });
    if (!res.ok) {
      setNotice({ type: "error", text: res.error || "Failed to add category." });
      return;
    }
    setCatName("");
    setCatSlug("");
    setCatDesc("");
    setNotice({ type: "success", text: "Category created." });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              SAVER Admin &amp; Moderation Console
            </h1>
            <Badge variant={isSupabaseMode ? "success" : "warning"}>
              {isSupabaseMode ? "Live Admin" : "Demo Admin"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Verify listings, review community reports, manage categories, and
            monitor platform activity.
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
            notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {notice.type === "error" ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Platform KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Registered Users</p>
          <p className="mt-1 text-2xl font-bold">{profiles.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Total Listings</p>
          <p className="mt-1 text-2xl font-bold">{listings.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Active Listings</p>
          <p className="mt-1 text-2xl font-bold text-primary">
            {activeListings.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Sold Listings</p>
          <p className="mt-1 text-2xl font-bold">{soldListings.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Open Reports</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">
            {openReports.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Completed Exchanges</p>
          <p className="mt-1 text-2xl font-bold">{completedTx.length}</p>
        </div>
      </div>

      <Tabs defaultValue="reports">
        <TabsList>
          <TabsTrigger value="reports">
            <Flag className="mr-1.5 h-3.5 w-3.5" />
            Reported Listings ({reports.length})
          </TabsTrigger>
          <TabsTrigger value="listings">
            <Package className="mr-1.5 h-3.5 w-3.5" />
            Manage Listings ({listings.length})
          </TabsTrigger>
          <TabsTrigger value="categories">
            <FolderPlus className="mr-1.5 h-3.5 w-3.5" />
            Categories ({categories.length})
          </TabsTrigger>
          <TabsTrigger value="users">
            <Users className="mr-1.5 h-3.5 w-3.5" />
            Users ({profiles.length})
          </TabsTrigger>
        </TabsList>

        {/* Reported Listings */}
        <TabsContent value="reports" className="space-y-3">
          {reports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-white p-10 text-center text-sm text-muted-foreground">
              No reported listings in the queue.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/product/${rep.listing_id}`}
                      className="font-semibold hover:text-primary"
                    >
                      {rep.listing?.title ?? rep.listing_id}
                    </Link>
                    <Badge
                      variant={
                        rep.status === "open"
                          ? "warning"
                          : rep.status === "resolved"
                          ? "success"
                          : "muted"
                      }
                      className="capitalize"
                    >
                      {rep.status}
                    </Badge>
                  </div>
                  <p className="text-xs font-medium text-foreground">
                    Reason: {rep.reason}
                  </p>
                  {rep.details && (
                    <p className="text-xs text-muted-foreground">
                      {rep.details}
                    </p>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    Reported by {rep.reporter?.full_name ?? rep.reporter_id} on{" "}
                    {formatDate(rep.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const res = await adminUpdateReport(rep.id, "dismissed");
                      setNotice(
                        res.ok
                          ? { type: "success", text: "Report dismissed." }
                          : { type: "error", text: res.error || "Failed." }
                      );
                    }}
                  >
                    Dismiss
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      const res = await adminUpdateReport(rep.id, "resolved");
                      setNotice(
                        res.ok
                          ? { type: "success", text: "Report marked resolved." }
                          : { type: "error", text: res.error || "Failed." }
                      );
                    }}
                  >
                    Resolve
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={async () => {
                      await adminUpdateListing(rep.listing_id, {
                        status: "removed",
                      });
                      await adminUpdateReport(
                        rep.id,
                        "resolved",
                        "Listing removed by admin."
                      );
                      setNotice({
                        type: "success",
                        text: "Listing removed and report resolved.",
                      });
                    }}
                  >
                    Remove Listing
                  </Button>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        {/* Manage Listings & Verification */}
        <TabsContent value="listings" className="space-y-3">
          {listings.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/product/${item.id}`}
                    className="font-semibold hover:text-primary"
                  >
                    {item.title}
                  </Link>
                  <Badge variant="outline" className="capitalize">
                    {item.status}
                  </Badge>
                  <Badge
                    variant={
                      item.verification_status === "verified"
                        ? "success"
                        : item.verification_status === "pending_review"
                        ? "warning"
                        : "muted"
                    }
                  >
                    {item.verification_status.replace("_", " ")}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatCurrency(item.price)} · Seller:{" "}
                  {item.seller?.full_name ?? item.seller_id} · {item.location}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await adminUpdateListing(item.id, {
                      verification_status: "verified",
                    });
                    setNotice(
                      res.ok
                        ? { type: "success", text: "Listing verified." }
                        : { type: "error", text: res.error || "Failed." }
                    );
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  Verify
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await adminUpdateListing(item.id, {
                      verification_status: "rejected",
                    });
                    setNotice(
                      res.ok
                        ? { type: "success", text: "Verification rejected." }
                        : { type: "error", text: res.error || "Failed." }
                    );
                  }}
                >
                  <XCircle className="h-3.5 w-3.5 text-amber-600" />
                  Reject
                </Button>
                <Button
                  size="sm"
                  variant={item.status === "removed" ? "secondary" : "destructive"}
                  onClick={async () => {
                    const nextStatus =
                      item.status === "removed" ? "active" : "removed";
                    const res = await adminUpdateListing(item.id, {
                      status: nextStatus,
                    });
                    setNotice(
                      res.ok
                        ? {
                            type: "success",
                            text: `Listing status set to ${nextStatus}.`,
                          }
                        : { type: "error", text: res.error || "Failed." }
                    );
                  }}
                >
                  {item.status === "removed" ? "Restore" : "Remove"}
                </Button>
              </div>
            </div>
          ))}
        </TabsContent>

        {/* Manage Categories */}
        <TabsContent value="categories" className="grid gap-6 md:grid-cols-12">
          <form
            onSubmit={handleCreateCategory}
            className="rounded-xl border border-border bg-card p-5 space-y-4 md:col-span-5 self-start"
          >
            <h3 className="font-semibold">Add New Category</h3>
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Category Name</Label>
              <Input
                id="cat-name"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Roofing & Insulation"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-slug">Slug (Optional)</Label>
              <Input
                id="cat-slug"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="roofing-insulation"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Input
                id="cat-desc"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Sheets, panels, and thermal barriers"
              />
            </div>
            <Button type="submit" className="w-full">
              Create Category
            </Button>
          </form>

          <div className="space-y-2.5 md:col-span-7">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-xl border border-border bg-card p-4"
              >
                <div>
                  <p className="font-semibold text-sm">{cat.name}</p>
                  <p className="text-xs text-muted-foreground">
                    /{cat.slug} — {cat.description}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await adminDeleteCategory(cat.id);
                    setNotice(
                      res.ok
                        ? { type: "success", text: "Category deleted." }
                        : { type: "error", text: res.error || "Cannot delete." }
                    );
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Users */}
        <TabsContent value="users" className="space-y-2.5">
          {profiles.map((prof) => (
            <div
              key={prof.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">
                    {prof.full_name}
                  </span>
                  <Badge
                    variant={prof.role === "admin" ? "success" : "secondary"}
                  >
                    {prof.role}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {prof.email} · {prof.location ?? "Location not set"}
                </p>
              </div>
              <span className="text-xs text-muted-foreground">
                Joined {formatDate(prof.created_at)}
              </span>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
