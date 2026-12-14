// lib/sanityImage.ts

/**
 * Appends Sanity CDN transformation params (`w`, `auto=format`, `q`, `fit=max`)
 * so Sanity's CDN serves resized WebP/AVIF directly without Vercel Image Optimization.
 * Local `/products/...` or non-Sanity URLs are returned unchanged.
 */
export function optimizeSanityUrl(
    url: string | undefined,
    width = 800,
    quality = 80
): string {
    if (!url) return "";
    if (!url.includes("cdn.sanity.io/")) return url;

    try {
        const parsed = new URL(url);
        parsed.searchParams.set("w", String(width));
        parsed.searchParams.set("auto", "format");
        parsed.searchParams.set("q", String(quality));
        if (!parsed.searchParams.has("fit")) {
            parsed.searchParams.set("fit", "max");
        }
        return parsed.toString();
    } catch {
        const sep = url.includes("?") ? "&" : "?";
        return `${url}${sep}w=${width}&auto=format&q=${quality}&fit=max`;
    }
}
