import { createClient } from 'next-sanity'
import { createImageUrlBuilder } from '@sanity/image-url'
import { SHOP_PRODUCTS, ShopProduct } from '@/data/shopProducts'
import { optimizeSanityUrl } from '@/lib/sanityImage'

export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'awvodzr6'
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
export const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2026-11-09'

export const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
})

// Alias export for convenience
export const client = sanityClient

const imageBuilder = createImageUrlBuilder({
  projectId,
  dataset,
})

export function urlFor(source: Parameters<typeof imageBuilder.image>[0]) {
  return imageBuilder.image(source).auto('format').quality(80)
}

function optimizeProductImages(product: ShopProduct): ShopProduct {
  return {
    ...product,
    frontImage: optimizeSanityUrl(product.frontImage, 800, 80),
    backImage: optimizeSanityUrl(product.backImage, 800, 80),
    gallery: Array.isArray(product.gallery)
      ? product.gallery.map((img) => optimizeSanityUrl(img, 1200, 80))
      : [],
  }
}

const PRODUCT_GROQ_FIELDS = `
  _id,
  "slug": slug.current,
  name,
  nameBn,
  "category": coalesce(category, "Signature Panjabi"),
  "categorySlug": coalesce(categorySlug, "signature-panjabi"),
  "tags": coalesce(tags, ["all", "signature-panjabi", "mens"]),
  price,
  originalPrice,
  "frontImage": frontImage.asset->url,
  "backImage": coalesce(backImage.asset->url, frontImage.asset->url),
  "gallery": coalesce(gallery[].asset->url, []),
  description,
  fabricDetails,
  materialsAndCare,
  shippingInfo,
  sizeChart,
  "sizes": coalesce(sizes, [40, 42, 44, 46]),
  "inStock": coalesce(inStock, true)
`

export async function getShopProducts(): Promise<ShopProduct[]> {
  try {
    const sanityProducts = await sanityClient.fetch<ShopProduct[]>(
      `*[_type == "product" && (!defined(inStock) || inStock == true)] | order(_createdAt desc) {
        ${PRODUCT_GROQ_FIELDS}
      }`,
      {},
      { next: { revalidate: 60 } }
    )

    if (sanityProducts && sanityProducts.length > 0) {
      return sanityProducts.map(optimizeProductImages)
    }
  } catch (error) {
    console.warn("Could not fetch products from Sanity CMS, using static fallback:", error)
  }

  // Gracefully fallback to static products if Sanity returns empty or encounters network error
  return SHOP_PRODUCTS
}

export async function getProductBySlug(slug: string): Promise<ShopProduct | null> {
  try {
    const product = await sanityClient.fetch<ShopProduct | null>(
      `*[_type == "product" && slug.current == $slug][0] {
        ${PRODUCT_GROQ_FIELDS}
      }`,
      { slug },
      { next: { revalidate: 60 } }
    )

    if (product) {
      return optimizeProductImages(product)
    }
  } catch (error) {
    console.warn(`Could not fetch product for slug "${slug}" from Sanity CMS:`, error)
  }

  // Fallback to static product
  const fallbackProduct = SHOP_PRODUCTS.find((p) => p.slug === slug)
  return fallbackProduct || null
}

export async function getFeaturedJubbaProduct(): Promise<ShopProduct> {
  try {
    const featured = await sanityClient.fetch<ShopProduct | null>(
      `*[_type == "product" && (!defined(inStock) || inStock == true) && isFeatured == true] | order(_createdAt desc)[0] {
        ${PRODUCT_GROQ_FIELDS}
      }`,
      {},
      { next: { revalidate: 60 } }
    )

    if (featured) {
      return optimizeProductImages(featured)
    }

    const sandProduct = await sanityClient.fetch<ShopProduct | null>(
      `*[_type == "product" && (!defined(inStock) || inStock == true) && (name match "*Sand*" || title match "*Sand*" || slug.current match "*sand*")] | order(_createdAt desc)[0] {
        ${PRODUCT_GROQ_FIELDS}
      }`,
      {},
      { next: { revalidate: 60 } }
    )

    if (sandProduct) {
      return optimizeProductImages(sandProduct)
    }

    const fallbackSanityJubba = await sanityClient.fetch<ShopProduct | null>(
      `*[_type == "product" && (!defined(inStock) || inStock == true) && (lower(category) match "thobe*" || lower(categorySlug) match "thobe*" || lower(name) match "*jubba*")] | order(_createdAt desc)[0] {
        ${PRODUCT_GROQ_FIELDS}
      }`,
      {},
      { next: { revalidate: 60 } }
    )

    if (fallbackSanityJubba) {
      return optimizeProductImages(fallbackSanityJubba)
    }
  } catch (error) {
    console.warn("Could not fetch featured Jubba product from Sanity CMS:", error)
  }

  return (
    SHOP_PRODUCTS.find(
      (p) => p.name.toLowerCase().includes("sand") || p.slug.toLowerCase().includes("sand")
    ) ||
    SHOP_PRODUCTS.find(
      (p) => p.categorySlug === "thobe" || p.name.toLowerCase().includes("jubba")
    ) ||
    SHOP_PRODUCTS[0]
  )
}

export async function getAllProductSlugs(): Promise<string[]> {
  try {
    const slugs = await sanityClient.fetch<string[]>(
      `*[_type == "product" && defined(slug.current)].slug.current`,
      {},
      { next: { revalidate: 60 } }
    )

    if (slugs && slugs.length > 0) {
      const staticSlugs = SHOP_PRODUCTS.map((p) => p.slug)
      return Array.from(new Set([...slugs, ...staticSlugs]))
    }
  } catch (error) {
    console.warn("Could not fetch product slugs from Sanity CMS:", error)
  }

  return SHOP_PRODUCTS.map((p) => p.slug)
}

export interface SanityReview {
  _id: string
  customerName: string
  reviewText: string
  rating: number
  category: 'all' | 'jubba' | 'panjabi'
  purchasedItem?: string
  featured?: boolean
  sortOrder?: number
}

export async function getReviews(): Promise<SanityReview[]> {
  try {
    const reviews = await sanityClient.fetch<SanityReview[]>(
      `*[_type == "review"] | order(coalesce(sortOrder, 999999) asc, _createdAt desc) {
        _id,
        customerName,
        reviewText,
        "rating": coalesce(rating, 5),
        "category": coalesce(category, "all"),
        purchasedItem,
        "featured": coalesce(featured, true),
        sortOrder
      }`,
      {},
      { next: { revalidate: 60 } }
    )
    return reviews || []
  } catch (error) {
    console.warn("Could not fetch reviews from Sanity CMS:", error)
    return []
  }
}

export async function getHomepageReviews(): Promise<SanityReview[]> {
  const allReviews = await getReviews()
  if (allReviews.length === 0) return []
  return allReviews.filter((r) => r.featured !== false)
}

export async function getProductPageReviews(
  productCategory?: string,
  productName?: string,
  limit = 6
): Promise<SanityReview[]> {
  const allReviews = await getReviews()
  if (allReviews.length === 0) return []

  const normalizedCat = productCategory?.trim().toLowerCase() || ""
  const isJubba =
    normalizedCat === "thobe" ||
    normalizedCat === "jubba" ||
    Boolean(productName?.toLowerCase().includes("jubba"))
  const targetCategory: 'jubba' | 'panjabi' = isJubba ? 'jubba' : 'panjabi'

  const matching = allReviews.filter((r) => r.category === targetCategory)
  const general = allReviews.filter((r) => r.category === 'all')
  const other = allReviews.filter((r) => r.category !== targetCategory && r.category !== 'all')

  const ordered = [...matching, ...general, ...other]
  return ordered.slice(0, limit)
}

const JUBBA_DISPLAY_ORDER = [
  "ash grey",
  "sand beige",
  "charcoal black",
  "pure white",
  "navy blue",
  "cream",
  "deep teal",
  "sand stone",
  "brown",
]

function getJubbaSortRank(name: string, slug: string): number {
  const haystack = `${name} ${slug}`.toLowerCase()
  const idx = JUBBA_DISPLAY_ORDER.findIndex((color) => haystack.includes(color))
  return idx === -1 ? JUBBA_DISPLAY_ORDER.length : idx
}

export async function getJubbaLandingProducts(): Promise<ShopProduct[]> {
  try {
    const products = await sanityClient.fetch<ShopProduct[]>(
      `*[_type == "product" && (!defined(inStock) || inStock == true) && (lower(category) match "thobe*" || lower(categorySlug) match "thobe*" || lower(name) match "*jubba*" || lower(name) match "*thobe*")] | order(_createdAt desc) {
        ${PRODUCT_GROQ_FIELDS}
      }`,
      {},
      { next: { revalidate: 60 } }
    )

    if (products && products.length > 0) {
      return [...products]
        .map(optimizeProductImages)
        .sort(
          (a, b) => getJubbaSortRank(a.name, a.slug) - getJubbaSortRank(b.name, b.slug)
        )
    }
  } catch (error) {
    console.warn("Could not fetch Jubba landing products from Sanity CMS:", error)
  }

  return SHOP_PRODUCTS.filter(
    (p) => p.categorySlug === "thobe" || p.name.toLowerCase().includes("jubba")
  ).sort((a, b) => getJubbaSortRank(a.name, a.slug) - getJubbaSortRank(b.name, b.slug))
}

