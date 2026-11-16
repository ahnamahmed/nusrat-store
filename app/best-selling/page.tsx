import { client } from "@/lib/sanity";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CatalogGrid, SanityProduct } from "@/components/CatalogGrid";

export const revalidate = 60; // Refresh every 60 seconds

const BEST_SELLING_QUERY = `*[_type == "product" && isBestSeller == true] | order(_createdAt desc) {
  _id,
  name,
  "slug": slug.current,
  category,
  price,
  originalPrice,
  "imageUrl": frontImage.asset->url
}`;

export default async function BestSellingPage() {
    const products: SanityProduct[] = await client.fetch(BEST_SELLING_QUERY);

    return (
        <>
            <Navbar />

            <main className="min-h-screen bg-white pt-28 pb-24 text-[#121212]">
                <div className="mx-auto max-w-[1200px] px-5 min-[810px]:px-6 min-[1200px]:px-10">
                    {/* Header */}
                    <div className="border-b border-[#ededed] pb-10 text-center">
                        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#B8860B]">
                            Client Favorites
                        </p>
                        <h1 className="font-serif-sc mt-3 text-3xl font-semibold uppercase tracking-wide text-[#121212] md:text-4xl">
                            Best Selling
                        </h1>
                        <p className="mx-auto mt-3 max-w-lg text-sm font-light text-[#121212]/65">
                            Our highest-rated Panjabis and Thobes, chosen repeatedly for fit, finish, and lasting comfort.
                        </p>
                    </div>

                    <CatalogGrid products={products} badgeType="bestseller" />
                </div>
            </main>

            <Footer />
        </>
    );
}