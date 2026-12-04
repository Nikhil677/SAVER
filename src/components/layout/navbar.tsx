"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { SaverLogo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils/format";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isSupabaseMode,
    user,
    notifications,
    wishlistIds,
    conversations,
    userLocation,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadNotifs = notifications.filter((n) => !n.is_read).length;
  const unreadMsgs = conversations.reduce(
    (sum, c) => sum + (c.unread_count ?? 0),
    0
  );

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/marketplace", label: "Explore Materials" },
    { href: "/#categories", label: "Categories" },
    { href: "/#how-it-works", label: "How It Works" },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      {!isSupabaseMode && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900">
          <span className="font-semibold">Demo Mode Active:</span> Browsing
          sample local construction surplus data. Configure Supabase in{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
            .env.local
          </code>{" "}
          for live production storage &amp; auth.
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <SaverLogo />

          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href.split("#")[0]) &&
                    !link.href.includes("#");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-secondary text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          {userLocation.source !== "unset" && (
            <Link
              href="/marketplace"
              className="hidden items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground xl:inline-flex"
              title="Change active discovery location"
            >
              <MapPin className="h-3.5 w-3.5 text-primary" />
              <span className="max-w-[140px] truncate">
                {userLocation.label}
              </span>
            </Link>
          )}

          {user ? (
            <>
              <Link
                href="/wishlist"
                className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Wishlist"
              >
                <Heart className="h-5 w-5" />
                {wishlistIds.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <Link
                href="/messages"
                className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Messages"
              >
                <MessageSquare className="h-5 w-5" />
                {unreadMsgs > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                    {unreadMsgs}
                  </span>
                )}
              </Link>

              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadNotifs > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-600 px-1 text-[10px] font-bold text-white">
                      {unreadNotifs}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-card p-3 shadow-lg z-50">
                    <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                      <span className="text-sm font-semibold">
                        Notifications
                      </span>
                      {unreadNotifs > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        No notifications yet.
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-1.5 overflow-y-auto">
                        {notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={async () => {
                              await markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.link) router.push(n.link);
                            }}
                            className={`w-full rounded-lg p-2.5 text-left transition-colors hover:bg-muted ${
                              !n.is_read ? "bg-secondary/50" : ""
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                {n.title}
                              </span>
                              <span className="shrink-0 text-[10px] text-muted-foreground">
                                {formatRelativeTime(n.created_at)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                              {n.body}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="mt-2 border-t border-border pt-2">
                      <Link
                        href="/dashboard?tab=alerts"
                        onClick={() => setNotifOpen(false)}
                        className="block text-center text-xs font-medium text-primary hover:underline"
                      >
                        Manage Alert Preferences
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </Button>

              {user.role === "admin" && (
                <Button variant="secondary" size="sm" asChild>
                  <Link href="/admin">
                    <ShieldCheck className="h-4 w-4" />
                    Admin
                  </Link>
                </Button>
              )}

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                title={`Signed in as ${user.full_name}`}
              >
                <LogOut className="h-4 w-4" />
                <span className="sr-only">Log out</span>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/auth/login">Login</Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href="/auth/register">Sign Up</Link>
              </Button>
            </>
          )}

          <Button size="sm" asChild>
            <Link href="/sell">
              <PlusCircle className="h-4 w-4" />
              Sell Materials
            </Link>
          </Button>
        </div>

        {/* Mobile menu button */}
        <div className="flex items-center gap-2 md:hidden">
          <Button size="sm" asChild>
            <Link href="/sell">Sell</Link>
          </Button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-lg border border-border p-2 text-foreground"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 border-t border-border" />
            {user ? (
              <>
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
                  <User className="h-4 w-4 text-primary" />
                  <span className="font-medium text-foreground">
                    {user.full_name}
                  </span>
                  {user.role === "admin" && (
                    <Badge variant="success">Admin</Badge>
                  )}
                </div>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
                >
                  Dashboard
                </Link>
                <Link
                  href="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
                >
                  Wishlist ({wishlistIds.length})
                </Link>
                <Link
                  href="/messages"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
                >
                  Messages {unreadMsgs > 0 ? `(${unreadMsgs} unread)` : ""}
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-muted"
                  >
                    Admin Panel
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-red-50"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="flex-1" asChild>
                  <Link href="/auth/login" onClick={() => setMobileOpen(false)}>
                    Login
                  </Link>
                </Button>
                <Button className="flex-1" asChild>
                  <Link
                    href="/auth/register"
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign Up
                  </Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
