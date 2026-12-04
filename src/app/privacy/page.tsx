export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground">
        Last updated: December 2026
      </p>
      <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">
          1. Location Privacy &amp; Address Protection
        </h2>
        <p>
          SAVER uses approximate neighborhood coordinates to calculate distances
          between buyers and sellers. Exact street addresses and pickup
          instructions are never publicly exposed on browse cards and are shared
          only when coordinated directly between transaction participants.
        </p>
      </section>
      <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">
          2. Account &amp; Message Security
        </h2>
        <p>
          Passwords are handled exclusively via Supabase Authentication and are
          never stored in plain text. Direct chat conversations are restricted
          by database Row Level Security policies so only participating buyers
          and sellers can read or send messages.
        </p>
      </section>
      <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">
          3. Purchase Invoices
        </h2>
        <p>
          Optional purchase invoices uploaded for material verification are
          stored in private storage buckets and reviewed only by authorized
          moderators.
        </p>
      </section>
    </div>
  );
}
