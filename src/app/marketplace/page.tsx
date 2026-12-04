import { Suspense } from "react";
import { MarketplaceClient } from "@/components/marketplace/marketplace-client";

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-muted-foreground">
          Loading marketplace listings...
        </div>
      }
    >
      <MarketplaceClient />
    </Suspense>
  );
}
