import Link from 'next/link'
import { ChevronRight, SlidersHorizontal } from 'lucide-react'
import { PetSizeFinderCard } from '@/components/marketing/pet-size-finder-card'
import { SectionHeading } from '@/components/marketing/section-heading'
import { ProductCard } from '@/components/products/product-card'
import { getProductSizeRecommendation, hasPetFinderCriteria, resolvePetFinderInput } from '@/lib/pet-size-finder'
import { ensureStoreSettings } from '@/lib/server/fulfillment'
import { getAllProducts, groupProductsByCategory } from '@/lib/store'
import type { Product } from '@/types/store'

export const dynamic = 'force-dynamic'

const speciesContent: Record<Product['animalType'], { eyebrow: string; title: string; description: string }> = {
  DOG: {
    eyebrow: 'Línea perros',
    title: 'Abrigo técnico para perros',
    description: 'Colección pensada para frío, viento y uso diario, con lectura clara por categoría.',
  },
  CAT: {
    eyebrow: 'Línea gatos',
    title: 'Abrigo liviano para gatos',
    description: 'Piezas térmicas, cómodas y más suaves en lectura visual para encontrar rápido lo que buscás.',
  },
  HUMAN: {
    eyebrow: 'Productos importados',
    title: 'Tecnología, hogar y más para tu día a día',
    description: 'Descubrí productos importados de distintas categorías, seleccionados para vos y tu casa.',
  },
}

const sortOptions = [
  { value: 'featured', label: 'Destacados' },
  { value: 'price-asc', label: 'Menor precio' },
  { value: 'price-desc', label: 'Mayor precio' },
  { value: 'name-asc', label: 'A a Z' },
] as const

type SortValue = (typeof sortOptions)[number]['value']

type FinderParams = {
  breed?: string
  dogName?: string
  chest?: string
  back?: string
  neck?: string
  weightKg?: string
}

function buildProductsHref(
  animal: Product['animalType'] | null,
  category: string | null,
  sort: SortValue,
  finderParams: FinderParams,
) {
  const params = new URLSearchParams()

  if (animal) {
    params.set('animal', animal)
  }

  if (category) {
    params.set('category', category)
  }

  if (sort !== 'featured') {
    params.set('sort', sort)
  }

  Object.entries(finderParams).forEach(([key, value]) => {
    if (value?.trim()) {
      params.set(key, value.trim())
    }
  })

  const query = params.toString()
  return query ? `/productos?${query}` : '/productos'
}

function getFilterChipClass(active: boolean) {
  return active
    ? 'border-black bg-black !text-white shadow-[0_10px_26px_rgba(0,0,0,0.14)]'
    : 'border-black/10 bg-white text-black/72 hover:border-black/20 hover:bg-black/[0.03] hover:text-black'
}

function sortProducts(items: Product[], sort: SortValue) {
  const cloned = [...items]

  if (sort === 'price-asc') {
    return cloned.sort((a, b) => a.price - b.price)
  }

  if (sort === 'price-desc') {
    return cloned.sort((a, b) => b.price - a.price)
  }

  if (sort === 'name-asc') {
    return cloned.sort((a, b) => a.name.localeCompare(b.name, 'es'))
  }

  return cloned.sort((a, b) => {
    const salesDiff = (b.salesCount ?? 0) - (a.salesCount ?? 0)

    if (salesDiff !== 0) {
      return salesDiff
    }

    return a.name.localeCompare(b.name, 'es')
  })
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams?: Promise<{ animal?: string; category?: string; sort?: string; breed?: string; dogName?: string; chest?: string; back?: string; neck?: string; weightKg?: string }>
}) {
  const settings = await ensureStoreSettings()
  const params = searchParams ? await searchParams : undefined
  const products = await getAllProducts()
  const hasDogProducts = products.some((product) => product.animalType === 'DOG')
  const hasCatProducts = products.some((product) => product.animalType === 'CAT')
  const hasHumanProducts = products.some((product) => product.animalType === 'HUMAN')
  const availableAnimals = {
    DOG: hasDogProducts,
    CAT: hasCatProducts,
    HUMAN: hasHumanProducts,
  } as const
  const requestedAnimal =
    params?.animal === 'CAT' ? 'CAT' : params?.animal === 'DOG' ? 'DOG' : params?.animal === 'HUMAN' ? 'HUMAN' : null
  const selectedAnimal = requestedAnimal && availableAnimals[requestedAnimal] ? requestedAnimal : null
  const selectedCategory = params?.category?.trim() ? params.category.trim() : null
  const selectedSort = sortOptions.some((option) => option.value === params?.sort)
    ? (params?.sort as SortValue)
    : 'featured'
  const finderParams = settings.petSizeFinderEnabled
    ? {
    breed: params?.breed?.trim() ?? '',
    dogName: params?.dogName?.trim() ?? '',
    chest: params?.chest?.trim() ?? '',
    back: params?.back?.trim() ?? '',
    neck: params?.neck?.trim() ?? '',
    weightKg: params?.weightKg?.trim() ?? '',
      }
    : {
        breed: '',
        dogName: '',
        chest: '',
        back: '',
        neck: '',
        weightKg: '',
      }
  const finderInput = settings.petSizeFinderEnabled
    ? resolvePetFinderInput({
        breed: finderParams.breed,
        dogName: finderParams.dogName,
        chest: finderParams.chest ? Number(finderParams.chest) : null,
        back: finderParams.back ? Number(finderParams.back) : null,
        neck: finderParams.neck ? Number(finderParams.neck) : null,
        weightKg: finderParams.weightKg ? Number(finderParams.weightKg) : null,
      })
    : resolvePetFinderInput({})
  const finderActive = settings.petSizeFinderEnabled && hasPetFinderCriteria(finderInput)
  const filteredByAnimal = selectedAnimal ? products.filter((product) => product.animalType === selectedAnimal) : products
  const allCategories = Array.from(new Set(filteredByAnimal.map((product) => product.category)))
  const normalizedCategory = selectedCategory
  const finderMatchedProducts = finderActive
    ? filteredByAnimal.filter((product) => getProductSizeRecommendation(product, finderInput))
    : filteredByAnimal
  const filteredProducts = normalizedCategory
    ? finderMatchedProducts.filter((product) => product.category === normalizedCategory)
    : finderMatchedProducts
  const sortedProducts = sortProducts(filteredProducts, selectedSort)
  const grouped = Array.from(groupProductsByCategory(sortedProducts).entries())

  return (
    <section className="shell pb-12 pt-6 md:pt-12">
      <div className="card-surface overflow-hidden p-5 md:p-9">
        <div className="max-w-3xl">
          <SectionHeading
            eyebrow={selectedAnimal ? speciesContent[selectedAnimal].eyebrow : normalizedCategory ?? 'Colección completa'}
            title={
              selectedAnimal
                ? speciesContent[selectedAnimal].title
                : normalizedCategory
                  ? `Productos de ${normalizedCategory}`
                  : 'Productos ordenados para encontrar más rápido'
            }
            description={
              selectedAnimal
                ? speciesContent[selectedAnimal].description
                : normalizedCategory
                  ? `Explorá nuestra selección de ${normalizedCategory.toLocaleLowerCase('es')}.`
                  : 'Explorá todas las categorías de Patagónicos: indumentaria para mascotas, tecnología, hogar y más.'
            }
          />
        </div>

        <div className="mt-8 space-y-5">
          {finderActive ? (
            <div className="rounded-[24px] border border-sky-200 bg-[linear-gradient(135deg,#f2f8ff_0%,#ebf5ff_100%)] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-800">Búsqueda activa</p>
              <p className="mt-2 text-sm leading-7 text-sky-950">
                {finderInput.dogName ? `${finderInput.dogName}: ` : ''}
                te estamos mostrando las prendas compatibles y el talle recomendado según pecho, lomo, cuello y peso cargados.
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs uppercase tracking-[0.14em] text-sky-800">
                {finderInput.preset ? <span className="rounded-full border border-sky-200 bg-white px-3 py-1">{finderInput.preset.label}</span> : null}
                {finderInput.chest ? <span className="rounded-full border border-sky-200 bg-white px-3 py-1">Pecho {finderInput.chest} cm</span> : null}
                {finderInput.back ? <span className="rounded-full border border-sky-200 bg-white px-3 py-1">Lomo {finderInput.back} cm</span> : null}
                {finderInput.neck ? <span className="rounded-full border border-sky-200 bg-white px-3 py-1">Cuello {finderInput.neck} cm</span> : null}
                {finderInput.weightKg ? <span className="rounded-full border border-sky-200 bg-white px-3 py-1">Peso {finderInput.weightKg} kg</span> : null}
              </div>
              <div className="mt-4">
                <Link href="/productos" className="inline-flex rounded-full border border-sky-200 bg-white px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-800 transition hover:bg-sky-700 hover:text-white">
                  Limpiar búsqueda
                </Link>
              </div>
            </div>
          ) : null}

          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-black/48">
              <SlidersHorizontal className="h-4 w-4" />
              Filtros
            </div>
            <div className="mt-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
              <Link
                href={buildProductsHref(null, normalizedCategory, selectedSort, finderParams)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${getFilterChipClass(selectedAnimal === null)}`}
              >
                Todo
              </Link>
              {hasDogProducts ? (
                <Link
                  href={buildProductsHref('DOG', normalizedCategory, selectedSort, finderParams)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${getFilterChipClass(selectedAnimal === 'DOG')}`}
                >
                  Perros
                </Link>
              ) : null}
              {hasCatProducts ? (
                <Link
                  href={buildProductsHref('CAT', normalizedCategory, selectedSort, finderParams)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${getFilterChipClass(selectedAnimal === 'CAT')}`}
                >
                  Gatos
                </Link>
              ) : null}
              {hasHumanProducts ? (
                <Link
                  href={buildProductsHref('HUMAN', normalizedCategory, selectedSort, finderParams)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${getFilterChipClass(selectedAnimal === 'HUMAN')}`}
                >
                  Importados
                </Link>
              ) : null}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/48">Categorías</p>
            <div className="mt-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
              <Link
                href={buildProductsHref(selectedAnimal, null, selectedSort, finderParams)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${getFilterChipClass(normalizedCategory === null)}`}
              >
                Todas
              </Link>
              {allCategories.map((category) => (
                <Link
                  key={category}
                  href={buildProductsHref(selectedAnimal, category, selectedSort, finderParams)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${getFilterChipClass(normalizedCategory === category)}`}
                >
                  {category}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/48">Ordenar por</p>
            <div className="mt-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
              {sortOptions.map((option) => (
                <Link
                  key={option.value}
                  href={buildProductsHref(selectedAnimal, normalizedCategory, option.value, finderParams)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${getFilterChipClass(selectedSort === option.value)}`}
                >
                  {option.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[300px_1fr]">
        <aside className={`space-y-4 ${settings.petSizeFinderEnabled ? '' : 'hidden xl:block'}`}>
          {settings.petSizeFinderEnabled ? (
            <PetSizeFinderCard
              compact
              initialValues={finderParams}
            />
          ) : null}

          <div className="card-surface hidden p-6 xl:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/48">Cómo recorrer</p>
            <div className="mt-4 space-y-3 text-sm leading-7 text-black/62">
              <p>Primero elegí si querés ver todo el catálogo o un departamento.</p>
              <p>Después filtrá por categoría para acotar la búsqueda sin repetir secciones.</p>
              <p>Las cards mantienen cuotas, precio y variantes para que la decisión sea más rápida.</p>
            </div>
          </div>

          <div className="card-surface hidden p-6 xl:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/48">Categorías visibles</p>
            <div className="mt-4 space-y-2">
              {allCategories.map((category) => {
                const count = filteredByAnimal.filter((product) => product.category === category).length

                return (
                  <Link
                    key={category}
                    href={buildProductsHref(selectedAnimal, category, selectedSort, finderParams)}
                    className={`flex items-center justify-between rounded-[18px] border px-4 py-3 text-sm transition ${
                      normalizedCategory === category
                        ? 'border-black bg-black !text-white shadow-[0_10px_24px_rgba(0,0,0,0.12)]'
                        : 'border-black/8 bg-[#fafaf8] text-black/74 hover:border-black/16 hover:bg-white'
                    }`}
                  >
                    <span className={`font-medium ${normalizedCategory === category ? '!text-white' : ''}`}>{category}</span>
                    <span className={`inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] ${normalizedCategory === category ? '!text-white' : ''}`}>
                      {count}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
        </aside>

        <div className="space-y-10">
          {grouped.length > 0 ? (
            grouped.map(([category, items]) => (
              <section key={category}>
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-black/50">Categoría</p>
                    <h2 className="mt-2 font-display text-3xl tracking-[-0.05em]">{category}</h2>
                  </div>
                  <p className="text-sm text-black/52">{items.length} disponibles</p>
                </div>
                <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {items.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      recommendedSize={
                        settings.petSizeFinderEnabled
                          ? getProductSizeRecommendation(product, finderInput)?.sizeLabel
                          : undefined
                      }
                    />
                  ))}
                </div>
              </section>
            ))
          ) : (
            <div className="card-surface p-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/48">Sin resultados</p>
              <h2 className="mt-3 font-display text-3xl tracking-[-0.05em]">No encontramos productos con ese filtro</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-black/62">
                Probá volver a todas las categorías o cambiar de departamento para ver más opciones disponibles.
              </p>
              <div className="mt-6">
                <Link href="/productos" className="button-secondary">
                  Ver todo el catálogo
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
