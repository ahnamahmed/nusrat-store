import { getJubbaLandingProducts } from "@/lib/sanity";
import JubbaLandingClient from "./JubbaLandingClient";

export const revalidate = 60;

export default async function ArabianJubbaCollectionPage() {
    const products = await getJubbaLandingProducts();
    return <JubbaLandingClient initialProducts={products} />;
}
