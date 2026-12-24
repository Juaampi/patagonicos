import { BrandPaw } from '@/components/brand/brand-paw'

export function BrandStory() {
  return (
    <section className="shell mt-16 md:mt-20">
      <div className="relative overflow-hidden rounded-[36px] border border-black/8 bg-[#f5f5f2] px-6 py-10 md:px-10 md:py-14">
        <div className="pointer-events-none absolute -right-6 top-8 opacity-[0.08]">
          <BrandPaw className="h-24 w-24 text-black md:h-32 md:w-32" />
        </div>
        <div className="pointer-events-none absolute bottom-6 left-4 opacity-[0.06]">
          <BrandPaw className="h-20 w-20 -rotate-12 text-black md:h-24 md:w-24" />
        </div>

        <div className="relative grid gap-8 xl:grid-cols-[0.82fr_1.18fr] xl:gap-12">
          <div>
            <div className="flex items-center gap-3">
              <BrandPaw className="h-8 w-8 opacity-90" />
              <p className="eyebrow">Quiénes somos</p>
            </div>
            <h2 className="mt-4 max-w-[12ch] font-display text-4xl tracking-[-0.06em] text-black md:text-5xl">
              Una marca que crece sin perder su esencia.
            </h2>
          </div>

          <div className="max-w-3xl space-y-5 text-[15px] leading-8 text-black/68 md:text-base">
            <p>
              Patagónicos nació desde el amor y la empatía hacia los animales.
            </p>
            <p>
              Empezamos creando abrigo y accesorios para mascotas, inspirados en el clima y la vida
              de la Patagonia.
            </p>
            <p>
              Hoy ampliamos ese universo: seleccionamos productos importados de tecnología, hogar y
              otras categorías para acompañarte también en tu día a día.
            </p>
            <p>
              Seguimos comprometidos con el bienestar animal: donamos el 5% de cada compra a
              refugios de toda Argentina.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
