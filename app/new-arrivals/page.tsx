import { client } from "@/lib/sanity";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CatalogGrid, SanityProduct } from "@/components/CatalogGrid";

export const revalidate = 60; // Refresh every 60 seconds

const NEW_ARRIVALS_QUERY = `*[_type == "product" && isNewArrival == true] | order(_createdAt desc) {
  _id,
  "name": title,
  "slug": slug.current,
  "category": category->title,
  price,
  originalPrice,
  "imageUrl": images[0].asset->url
}`;

export default async function NewArrivalsPage() {
    const products: SanityProduct[] = await client.fetch(NEW_ARRIVALS_QUERY);

    return (
        <>
            <Navbar />
            <main className="min-h-screen bg-[#FAF8F5] pt-28 pb-24 text-[#121212]">
                <div className="mx-auto max-w-[1200px] px-5 min-[810px]:px-6 min-[1200px]:px-10">
                    <div className="border-b border-[#121212]/10 pb-10 text-center">
                        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#B8860B]">
                            Latest Collection
                        </p>
                        <h1 className="font-serif-sc mt-3 text-3xl font-semibold uppercase tracking-wide text-[#121212] md:text-4xl">
                            New Arrivals
                        </h1>
                    </div>

                    <CatalogGrid products={products} badgeType="new" />
                </div>
            </main>
            <Footer />
        </>
    );
}