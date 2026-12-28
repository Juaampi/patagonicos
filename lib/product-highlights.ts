import type { Product } from '@/types/store'

export function isBestSellerHighlight(product: Pick<Product, 'productStar'>) {
  return product.productStar === true
}
