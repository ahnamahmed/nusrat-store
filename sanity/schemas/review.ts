import { defineType, defineField } from 'sanity'

export const review = defineType({
  name: 'review',
  title: 'Customer Review',
  type: 'document',
  fields: [
    defineField({
      name: 'customerName',
      title: 'Customer Name',
      type: 'string',
      description: 'e.g. "তানভীর আহমেদ" or "Tanvir Ahmed, Banani"',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'reviewText',
      title: 'Review Text',
      type: 'text',
      rows: 4,
      description: 'Supports Bangla and English.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'rating',
      title: 'Rating (1–5)',
      type: 'number',
      initialValue: 5,
      validation: (rule) => rule.required().min(1).max(5).integer(),
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      options: {
        list: [
          { title: 'General / All', value: 'all' },
          { title: 'Arabian Jubba / Thobe', value: 'jubba' },
          { title: 'Panjabi', value: 'panjabi' },
        ],
        layout: 'dropdown',
      },
      initialValue: 'all',
    }),
    defineField({
      name: 'purchasedItem',
      title: 'Purchased Item (Optional)',
      type: 'string',
      description: 'e.g. "Charcoal Black Jubba • 54 - M"',
    }),
    defineField({
      name: 'featured',
      title: 'Featured on Homepage',
      type: 'boolean',
      initialValue: true,
      description: 'Controls whether this review appears on the homepage.',
    }),
    defineField({
      name: 'sortOrder',
      title: 'Sort Order (Optional)',
      type: 'number',
      description: 'Lower numbers appear first.',
    }),
  ],
  preview: {
    select: {
      title: 'customerName',
      subtitle: 'purchasedItem',
      category: 'category',
      rating: 'rating',
    },
    prepare({ title, subtitle, category, rating }) {
      const stars = '★'.repeat(Math.max(1, Math.min(5, rating || 5)))
      const catLabel = category || 'all'
      return {
        title: title || 'Untitled Review',
        subtitle: `${stars} • ${catLabel}${subtitle ? ` • ${subtitle}` : ''}`,
      }
    },
  },
})
