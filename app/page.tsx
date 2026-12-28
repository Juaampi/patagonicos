import { HeroSlider } from '@/components/marketing/hero-slider'
import { AdoptionShowcase } from '@/components/adoption/adoption-showcase'
import { BarilocheDeliveryCountdown } from '@/components/marketing/bariloche-delivery-countdown'
import { BrandStory } from '@/components/marketing/brand-story'
import { PetSizeFinderCard } from '@/components/marketing/pet-size-finder-card'
import { ShoppingBenefits } from '@/components/marketing/shopping-benefits'
import { SectionHeading } from '@/components/marketing/section-heading'
import { ProductFeature } from '@/components/products/product-feature'
import { ProductCard } from '@/components/products/product-card'
import { faqItems } from '@/lib/store-data'
import { getPublicAdoptionPets } from '@/lib/server/adoption'
import { ensureStoreSettings } from '@/lib/server/fulfillment'
import { getAllProducts, getStarProduct, groupProductsByCategory } from '@/lib/store'
import { ArrowUpRight, Cpu, House, Package, PawPrint } from 'lucide-react'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

const speciesMeta = {
  DOG: {
    eyebrow: 'Perros',
    title: 'Abrigo y accesorios para perros',
    description:
      'Prendas y accesorios para acompañarlos en sus paseos, en casa y en cada aventura.',
  },
  CAT: {
    eyebrow: 'Gatos',
    title: 'Abrigo premium para gatos sensibles al frío',
    description:
      'Piezas más livianas, cómodas y térmicas para interior frío, traslados y mascotas que necesitan cobertura extra.',
  },
  HUMAN: {
    eyebrow: 'Importados para todos los días',
    title: 'Tecnología, hogar y nuevos hallazgos',
    description:
      'Productos importados seleccionados para hacer más simple y disfrutable tu día a día.',
  },
} as const

const departments = [
  {
    number: '01',
    title: 'Para perros',
    description: 'Abrigo, indumentaria y accesorios.',
    href: '/productos?animal=DOG',
    icon: PawPrint,
  },
  {
    number: '02',
    title: 'Tecnología',
    description: 'Gadgets y soluciones para todos los días.',
    href: '/productos?category=Tecnología',
    icon: Cpu,
  },
  {
    number: '03',
    title: 'Hogar',
    description: 'Ideas prácticas, cocina y cafeteras.',
    href: '/productos?category=Hogar',
    icon: House,
  },
  {
    number: '04',
    title: 'Otros importados',
    description: 'Novedades y hallazgos para descubrir.',
    href: '/productos?category=Otros%20importados',
    icon: Package,
  },
]

function renderCategoryBlocks(animalProducts: Awaited<ReturnType<typeof getAllProducts>>) {
  const grouped = Array.from(groupProductsByCategory(animalProducts).entries())

  return grouped.map(([category, items]) => (
    <section key={category} className="mt-10">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-black/44">Categoría</p>
          <h3 className="mt-2 font-display text-3xl tracking-[-0.05em] md:text-4xl">{category}</h3>
        </div>
        <p className="max-w-2xl text-sm leading-7 text-black/58">
          {items.length} producto{items.length > 1 ? 's' : ''} disponible{items.length > 1 ? 's' : ''} en esta categoría.
        </p>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {items.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  ))
}

export default async function HomePage() {
  const settings = await ensureStoreSettings()
  const starProduct = await getStarProduct()
  const allProducts = await getAllProducts()
  const dogProducts = allProducts.filter((product) => product.animalType === 'DOG')
  const catProducts = allProducts.filter((product) => product.animalType === 'CAT')
  const humanProducts = allProducts.filter((product) => product.animalType === 'HUMAN')
  const comboProducts = allProducts.filter((product) => product.comboArmable)
  const adoptionPets = await getPublicAdoptionPets()
  const hasCatProducts = catProducts.length > 0
  const hasHumanProducts = humanProducts.length > 0

  return (
    <>
      <HeroSlider />

      <section id="departamentos" className="shell mt-10 scroll-mt-32 md:mt-14">
        <SectionHeading
          eyebrow="Patagónicos importadores"
          title="Un mundo de productos para todos los días"
          description="Seguimos acompañando a tus mascotas y sumamos tecnología, hogar y productos importados elegidos para vos."
        />
        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {departments.map((department) => {
            const Icon = department.icon

            return (
              <Link
                key={department.title}
                href={department.href}
                className="group relative isolate overflow-hidden rounded-[28px] border border-black/8 bg-white p-5 shadow-[0_12px_36px_rgba(17,24,39,0.04)] transition duration-300 hover:-translate-y-1 hover:border-emerald-900/20 hover:shadow-[0_22px_52px_rgba(17,24,39,0.11)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800 md:p-6"
              >
                <span className="pointer-events-none absolute -right-10 -top-12 -z-10 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(23,107,96,0.1),transparent_70%)] transition duration-500 group-hover:scale-150" />
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#176b60] ring-1 ring-emerald-900/5 transition duration-300 group-hover:rotate-[-4deg] group-hover:bg-[#102d2a] group-hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-black/55">{department.number} / 04</span>
                </div>
                <h3 className="mt-6 font-display text-2xl tracking-[-0.04em]">{department.title}</h3>
                <p className="mt-2 text-sm leading-6 text-black/58">{department.description}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#176b60]">
                  Explorar sección
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {starProduct ? <ProductFeature product={starProduct} /> : null}

      {comboProducts.length > 0 ? (
        <section className="shell mt-12 md:mt-20">
          <SectionHeading
            eyebrow="Productos 2x1"
            title="Llevás 2 y el segundo va gratis"
            description="Selección marcada con promo armable para que la veas rápido apenas entrás al sitio."
          />
          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {comboProducts.slice(0, 6).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      {settings.petSizeFinderEnabled ? (
        <section className="shell mt-12 md:mt-20">
          <PetSizeFinderCard />
        </section>
      ) : null}

      <section className="shell mt-12 md:mt-20">
        <SectionHeading
          eyebrow={speciesMeta.DOG.eyebrow}
          title={speciesMeta.DOG.title}
          description={speciesMeta.DOG.description}
        />
        {renderCategoryBlocks(dogProducts)}
      </section>

      {hasCatProducts ? (
        <section className="shell mt-14 md:mt-24">
          <SectionHeading
            eyebrow={speciesMeta.CAT.eyebrow}
            title={speciesMeta.CAT.title}
            description={speciesMeta.CAT.description}
          />
          {renderCategoryBlocks(catProducts)}
        </section>
      ) : null}

      {hasHumanProducts ? (
        <section className="shell mt-14 md:mt-24">
          <SectionHeading
            eyebrow={speciesMeta.HUMAN.eyebrow}
            title={speciesMeta.HUMAN.title}
            description={speciesMeta.HUMAN.description}
          />
          {renderCategoryBlocks(humanProducts)}
        </section>
      ) : null}

      <BrandStory />

      <ShoppingBenefits
        localDeliveryFreeThreshold={settings.localDeliveryFreeThreshold}
        barilocheEnabled={settings.barilocheEnabled}
      />

      <section className="shell mt-12 md:mt-20">
        <div className="changes-highlight overflow-hidden rounded-[36px] border border-[#cfe5d9] bg-[linear-gradient(135deg,#f5fbf7_0%,#edf7f1_52%,#e2f3ea_100%)] p-7 md:p-10">
          <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr] xl:items-center">
            <div>
              <p className="eyebrow">Cambios de talle</p>
              <h2 className="changes-highlight__title mt-4 max-w-4xl font-display text-4xl tracking-[-0.05em] md:text-5xl">
                Si no le quedó perfecto, armamos un flujo claro para cambiar la prenda sin vueltas.
              </h2>
              <p className="changes-highlight__copy mt-5 max-w-3xl text-base leading-8 text-black/62">
                Entendemos que no todas las mascotas tienen el mismo porte, aun dentro del mismo peso o raza. Por eso explicamos paso a paso cómo funciona el cambio por talle, qué condiciones tiene y cómo se sigue desde el panel.
              </p>
            </div>
            <div className="changes-highlight__panel rounded-[28px] border border-black/8 bg-white/88 p-6 backdrop-blur-sm">
              <p className="changes-highlight__panel-copy text-sm leading-7 text-black/64">
                El sistema te permite pedir el cambio para la misma prenda en un talle mayor o menor, confirmar cuando despachaste la original y seguir todo desde tu cuenta.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/cambios"
                  className="inline-flex rounded-full bg-emerald-700 px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-black"
                >
                  Ir a cambios
                </Link>
                <Link
                  href="/guia-de-talles"
                  className="inline-flex rounded-full border border-black/10 px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-black/78 transition hover:bg-black hover:text-white"
                >
                  Ver guía de talles
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <AdoptionShowcase pets={adoptionPets.slice(0, 6)} />

      {settings.barilocheEnabled ? (
        <section className="shell mt-12 md:mt-20">
          <div className="rounded-[36px] bg-black px-8 py-14 text-white md:px-12">
            <p className="eyebrow text-white/58">Bariloche</p>
            <h2 className="mt-4 font-display text-4xl tracking-[-0.05em] md:text-6xl">
              Una operación pensada para clima real, con ventana comercial viva.
            </h2>
            <div className="mt-5 max-w-2xl text-base leading-8 text-white/72">
              <BarilocheDeliveryCountdown variant="block" light />
            </div>
          </div>
        </section>
      ) : null}

      <section className="shell mt-12 md:mt-20 mb-4 grid gap-6 xl:grid-cols-2">
        <div className="card-surface p-5 md:p-9">
          <SectionHeading
            eyebrow="Preguntas frecuentes"
            title="Comprá con toda la información clara"
            description="Encontrá respuestas sobre envíos, productos, cambios y formas de pago."
          />
        </div>
        <div className="space-y-4">
          {faqItems.map((faq) => (
            <article key={faq.question} className="card-surface p-6">
              <h3 className="font-display text-2xl tracking-[-0.04em]">{faq.question}</h3>
              <p className="mt-3 text-sm leading-7 text-black/62">{faq.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
