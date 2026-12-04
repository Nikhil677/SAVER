"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ExternalLink,
  MessageSquare,
  Send,
  User,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatRelativeTime } from "@/lib/utils/format";

function MessagesInbox() {
  const searchParams = useSearchParams();
  const initialConvId = searchParams.get("conversation");
  const {
    isSupabaseMode,
    user,
    conversations,
    messages,
    sendMessage,
    markConversationRead,
  } = useApp();

  const myConversations = useMemo(
    () =>
      user
        ? conversations.filter(
            (c) => c.buyer_id === user.id || c.seller_id === user.id
          )
        : [],
    [conversations, user]
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    initialConvId ?? null
  );
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialConvId) {
      setSelectedId(initialConvId);
    } else if (!selectedId && myConversations.length > 0) {
      setSelectedId(myConversations[0].id);
    }
  }, [initialConvId, selectedId, myConversations]);

  const activeConversation = useMemo(
    () => myConversations.find((c) => c.id === selectedId) ?? null,
    [myConversations, selectedId]
  );

  const activeMessages = useMemo(() => {
    if (!activeConversation) return [];
    return messages.filter((m) => m.conversation_id === activeConversation.id);
  }, [messages, activeConversation]);

  useEffect(() => {
    if (activeConversation) {
      markConversationRead(activeConversation.id);
    }
  }, [activeConversation, markConversationRead]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <MessageSquare className="mx-auto h-10 w-10 text-primary" />
        <h1 className="text-2xl font-bold">Sign in to access Messages</h1>
        <p className="text-sm text-muted-foreground">
          Discuss material condition, pricing, and pickup arrangements directly
          with buyers and sellers.
        </p>
        <Button asChild>
          <Link href="/auth/login?next=/messages">Sign In</Link>
        </Button>
      </div>
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draft.trim()) return;
    setErrorMsg(null);
    setSending(true);
    const res = await sendMessage(activeConversation.id, draft);
    setSending(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Failed to send message.");
      return;
    }
    setDraft("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
          <p className="text-sm text-muted-foreground">
            {isSupabaseMode
              ? "Real-time buyer-seller conversations secured by Row Level Security."
              : "Demo Mode local chat preview (connect Supabase for live multi-user Realtime)."}
          </p>
        </div>
        {!isSupabaseMode && <Badge variant="warning">Demo Chat Mode</Badge>}
      </div>

      <div className="grid h-[620px] overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:grid-cols-12">
        {/* Conversation List */}
        <div className="flex flex-col border-b border-border md:col-span-4 md:border-b-0 md:border-r">
          <div className="border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Conversations ({myConversations.length})
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {myConversations.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No conversations yet. Visit any listing and click{" "}
                <strong>Contact / Message Seller</strong>.
              </div>
            ) : (
              myConversations.map((conv) => {
                const other =
                  conv.buyer_id === user.id ? conv.seller : conv.buyer;
                const isSelected = conv.id === activeConversation?.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedId(conv.id)}
                    className={`w-full p-4 text-left transition-colors hover:bg-muted/60 ${
                      isSelected ? "bg-secondary/60" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {other?.full_name ?? "Marketplace User"}
                      </span>
                      <span className="text-[11px] text-muted-foreground shrink-0">
                        {formatRelativeTime(conv.last_message_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-primary truncate">
                      {conv.listing?.title ?? "Material inquiry"}
                    </p>
                    {conv.last_message && (
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
                        {conv.last_message.content}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Chat Window */}
        <div className="flex flex-col md:col-span-8">
          {!activeConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-muted-foreground">
              <MessageSquare className="mb-3 h-10 w-10 opacity-40" />
              <p className="text-sm font-medium">
                Select a conversation to view messages
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">
                      {(activeConversation.buyer_id === user.id
                        ? activeConversation.seller?.full_name
                        : activeConversation.buyer?.full_name) ??
                        "Marketplace Member"}
                    </p>
                    {activeConversation.listing && (
                      <Link
                        href={`/product/${activeConversation.listing.id}`}
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline truncate"
                      >
                        <span className="truncate">
                          {activeConversation.listing.title} (
                          {formatCurrency(activeConversation.listing.price)})
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {activeMessages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Start the conversation! Ask about material measurements,
                    storage condition, or pickup schedule.
                  </p>
                ) : (
                  activeMessages.map((msg) => {
                    const isMine = msg.sender_id === user.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                            isMine
                              ? "bg-primary text-primary-foreground"
                              : "border border-border bg-white text-foreground"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          <p
                            className={`mt-1 text-[10px] ${
                              isMine
                                ? "text-emerald-100"
                                : "text-muted-foreground"
                            }`}
                          >
                            {formatRelativeTime(msg.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="border-t border-border bg-white p-4 space-y-2"
              >
                {errorMsg && (
                  <p className="text-xs text-destructive">{errorMsg}</p>
                )}
                <div className="flex gap-2">
                  <Input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message about pickup, availability, or pricing..."
                    disabled={sending}
                  />
                  <Button type="submit" disabled={sending || !draft.trim()}>
                    <Send className="h-4 w-4" />
                    Send
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-muted-foreground">
          Loading inbox...
        </div>
      }
    >
      <MessagesInbox />
    </Suspense>
  );
}
