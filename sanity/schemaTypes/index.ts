import { type SchemaTypeDefinition } from 'sanity'
import { product } from '../schemas/product'
import { review } from '../schemas/review'

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [product, review],
}

