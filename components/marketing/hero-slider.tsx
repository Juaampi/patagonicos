import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Globe2, PackageCheck } from 'lucide-react'

export function HeroSlider() {
  return (
    <section className="relative isolate bg-black text-white">
      <div className="relative min-h-[calc(82svh-96px)] md:min-h-[calc(82svh-108px)]">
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

        <div className="relative z-10 flex min-h-[calc(82svh-96px)] items-center md:min-h-[calc(82svh-108px)]">
          <div className="shell w-full py-12 md:py-18">
            <div className="max-w-[33rem]">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/90 shadow-[0_12px_36px_rgba(0,0,0,0.16)] backdrop-blur-md">
                <PackageCheck className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />
                Patagónicos · importación seleccionada
              </p>
              <h1 className="mt-6 max-w-[12ch] font-display text-[clamp(2.7rem,8vw,5.2rem)] font-black leading-[0.94] tracking-[-0.075em] text-white">
                Importados para disfrutar.
              </h1>
              <p className="mt-5 max-w-[28rem] text-sm leading-6 text-white/85 md:text-base md:leading-7">
                Tecnología, hogar, cafeteras y accesorios para mascotas.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/productos"
                  className="inline-flex min-h-12 items-center gap-3 rounded-full bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#102d2a] shadow-[0_12px_32px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:bg-emerald-50"
                  style={{ color: '#102d2a' }}
                >
                  Descubrir productos
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
          <div className="absolute bottom-8 right-6 hidden items-center gap-3 rounded-2xl border border-white/20 bg-black/25 px-4 py-3 text-white/90 shadow-[0_16px_42px_rgba(0,0,0,0.18)] backdrop-blur-md md:flex lg:right-12">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-emerald-200">
              <Globe2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-white/60">Curaduría global</span>
              <span className="mt-1 block text-xs font-medium tracking-wide">Con espíritu patagónico</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
