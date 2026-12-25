import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, Sparkles } from 'lucide-react'

export function HeroSlider() {
  return (
    <section className="relative isolate bg-black text-white">
      <div className="relative min-h-[calc(100svh-96px)] md:min-h-[calc(100svh-108px)]">
        <Image
          src="/hero-header-otono.webp"
          alt="Perro con abrigo negro técnico en exterior durante temporada otoñal"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[68%_center] md:object-[76%_center] xl:object-[72%_center]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.8)_0%,rgba(0,0,0,0.58)_34%,rgba(0,0,0,0.26)_62%,rgba(0,0,0,0.18)_100%)] md:bg-[linear-gradient(90deg,rgba(0,0,0,0.76)_0%,rgba(0,0,0,0.46)_36%,rgba(0,0,0,0.16)_66%,rgba(0,0,0,0.1)_100%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(91,192,170,0.18),transparent_30%)]" />

        <div className="relative z-10 flex min-h-[calc(100svh-96px)] items-center md:min-h-[calc(100svh-108px)]">
          <div className="shell w-full py-12 md:py-18">
            <div className="max-w-[33rem]">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/90 shadow-[0_12px_36px_rgba(0,0,0,0.16)] backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />
                Una selección con espíritu patagónico
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/72 md:text-[12px]">
                Patagónicos importadores
              </p>
              <p className="mt-3 text-sm font-semibold uppercase tracking-[0.16em] text-white/88 md:text-[15px]">
                Mascotas · tecnología · hogar
              </p>
              <h1 className="mt-5 max-w-[11ch] font-display text-[clamp(2.45rem,8vw,5.1rem)] font-black leading-[0.92] tracking-[-0.075em] text-white">
                Elegidos para acompañarte todos los días.
              </h1>
              <p className="mt-5 max-w-[34rem] text-[14px] leading-6 text-white/84 md:mt-6 md:text-[17px] md:leading-8">
                Indumentaria y accesorios para perros, tecnología, hogar y productos importados para vos. Además, donamos el 5% de cada compra a refugios de animales de toda Argentina.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/productos"
                  className="inline-flex min-h-12 items-center gap-3 rounded-full bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#102d2a] shadow-[0_12px_32px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:bg-emerald-50"
                  style={{ color: '#102d2a' }}
                >
                  Explorar la tienda
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="#departamentos"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/30 bg-black/15 px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm transition hover:border-white/55 hover:bg-white/12"
                >
                  Ver categorías
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
