export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight">
        Terms of Service
      </h1>
      <p className="text-sm text-muted-foreground">
        Last updated: December 2026
      </p>
      <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">
          1. Marketplace Listings &amp; Accuracy
        </h2>
        <p>
          Sellers are responsible for uploading genuine photographs of their
          surplus construction materials and accurately stating quantity, unit,
          and condition (Brand New, Unused Surplus, Slightly Used, or Reusable).
        </p>
      </section>
      <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">
          2. Pricing &amp; Advisory Estimates
        </h2>
        <p>
          SAVER&apos;s Price Recommendation tool provides non-binding resale
          estimates based on condition, quantity, and comparable listings. Sellers
          retain full control over final listing prices.
        </p>
      </section>
      <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">
          3. Moderation &amp; Reviews
        </h2>
        <p>
          Users may report suspicious or misleading listings for administrator
          review. Seller reviews may only be submitted by buyers who completed a
          verified transaction.
        </p>
      </section>
    </div>
  );
}
