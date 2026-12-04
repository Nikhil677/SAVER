import { getListingByIdServer } from "@/lib/services/server-data";
import { ProductDetailClient } from "@/components/product/product-detail-client";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { data: listing, error } = await getListingByIdServer(id);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          <strong>Error loading product:</strong> {error}
        </div>
      </div>
    );
  }

  return <ProductDetailClient listingId={id} serverListing={listing} />;
}
