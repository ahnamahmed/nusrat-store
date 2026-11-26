import { defineType, defineField } from 'sanity'

export const product = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Product Name (English)',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {
        source: 'name',
        maxLength: 96,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'nameBn',
      title: 'Product Name (Bengali)',
      type: 'string',
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      initialValue: 'Signature Panjabi',
    }),
    defineField({
      name: 'categorySlug',
      title: 'Category Slug',
      type: 'string',
      initialValue: 'signature-panjabi',
    }),
    defineField({
      name: "isNewArrival",
      title: "New Arrival",
      type: "boolean",
      initialValue: false,
      description: "Show this product on the New Arrivals page",
    }),
    defineField({
      name: "isBestSeller",
      title: "Best Seller",
      type: "boolean",
      initialValue: false,
      description: "Show this product on the Best Selling page",
    }),
    defineField({
      name: "isFeatured",
      title: "Feature on Homepage",
      type: "boolean",
      initialValue: false,
      description: "Show this product in the Signature Collection featured section on the homepage",
    }),
    defineField({
      name: 'tags',
      title: 'Tags',
      type: 'array',
      of: [{ type: 'string' }],
      initialValue: ['all', 'signature-panjabi', 'mens'],
    }),
    defineField({
      name: 'price',
      title: 'Price (৳)',
      type: 'number',
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: 'originalPrice',
      title: 'Original Price (৳)',
      type: 'number',
    }),
    defineField({
      name: 'frontImage',
      title: 'Front Image',
      type: 'image',
      options: { hotspot: true },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'backImage',
      title: 'Back Image',
      type: 'image',
      options: { hotspot: true },
    }),
    defineField({
      name: 'gallery',
      title: 'Gallery Images',
      type: 'array',
      of: [{ type: 'image', options: { hotspot: true } }],
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'fabricDetails',
      title: 'Fabric Details',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'materialsAndCare',
      title: 'Materials & Care',
      type: 'text',
      rows: 4,
      description: 'Content for the "Materials & Care" accordion on the product page.',
    }),
    defineField({
      name: 'shippingInfo',
      title: 'Shipping Information',
      type: 'text',
      rows: 4,
      description: 'Content for the "Shipping Information" accordion on the product page.',
    }),
    defineField({
      name: 'sizeChart',
      title: 'Size Chart',
      type: 'text',
      rows: 6,
      description: 'Line-by-line size chart for the "Size Chart" accordion (line breaks are preserved).',
    }),
    defineField({
      name: 'sizes',
      title: 'Available Sizes',
      type: 'array',
      of: [{ type: 'string' }],
      initialValue: ['40', '42', '44', '46'],
      description: 'Enter size labels such as "40", "42", "52 - S", "52 - M", or "52 - L".',
    }),
    defineField({
      name: 'inStock',
      title: 'In Stock',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'category',
      media: 'frontImage',
      price: 'price',
    },
    prepare({ title, subtitle, media, price }) {
      return {
        title,
        subtitle: `${subtitle || 'Signature Panjabi'} • ৳${price || 0}`,
        media,
      }
    },
  },
})

