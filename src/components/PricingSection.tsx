import { ArrowRight, ArrowUpRight, Check, Plus } from 'lucide-react';

interface PricingPlan {
  name: string;
  price: string;
  summary: string;
  items: readonly string[];
  note: string;
  cta: string;
  featured?: boolean;
}

const PLANS: readonly PricingPlan[] = [
  {
    name: 'Inicio',
    price: 'ARS 50.000',
    summary: '1 reel de producto o servicio',
    items: [
      '1 reel vertical 9:16',
      'Armado desde fotos reales o generación con IA',
      'Escenas y edición',
    ],
    note: 'Valor base por una pieza. Duración, complejidad y revisiones se definen con el resumen del proyecto.',
    cta: 'Quiero el plan Inicio',
  },
  {
    name: 'Multiformato',
    price: 'ARS 100.000',
    summary: '2 reels de producto o servicio',
    items: [
      '2 reels verticales 9:16',
      'Misma estética en ambas piezas',
      'Armado desde fotos reales o generación con IA',
      'Escenas y edición',
    ],
    note: '1 ronda de ajustes incluida por pack.',
    cta: 'Quiero Multiformato',
  },
  {
    name: 'Test de ganchos',
    price: 'ARS 175.000',
    summary: '1 cuerpo + 5 ganchos',
    items: [
      'Un cuerpo de anuncio y 5 aperturas distintas de 3 segundos: 5 versiones 9:16 del mismo anuncio',
      'Archivos nombrados por variante, listos para Meta y TikTok Ads',
      'Subtítulos dinámicos de alta retención incluidos',
      'Entrega en 3 a 5 días hábiles',
    ],
    note: 'Para encontrar qué apertura retiene más antes de escalar la inversión.',
    cta: 'Quiero mi test de ganchos',
    featured: true,
  },
];

export function PricingSection() {
  return (
    <section
      id="launchOffer"
      aria-labelledby="pricing-heading"
      className="scroll-mt-20 border-t border-white/[0.06] bg-[#0F1215]/76 py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#9CA0A5] uppercase">
              Planes y precios
            </p>
            <h2
              id="pricing-heading"
              className="mt-3 font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-[#F3F5F6]"
            >
              Elegí <span className="text-[#9CA0A5]">cuánto producir.</span>
            </h2>
          </div>
          <p className="text-sm text-[#9CA0A5]">
            <strong className="font-semibold text-[#F3F5F6]">Valores por volumen</strong>, con
            entrega en 3 a 5 días hábiles.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <article
              key={plan.name}
              className={`flex flex-col justify-between rounded-2xl border p-7 ${
                plan.featured
                  ? 'border-[#CFE65A]/45 bg-[#161B20]/95'
                  : 'border-white/[0.08] bg-[#161A20]/88'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-base font-semibold text-[#F3F5F6]">
                    {plan.name}
                  </h3>
                  {plan.featured && (
                    <span className="text-[11px] font-semibold tracking-[0.06em] text-[#CFE65A] uppercase">
                      Recomendado
                    </span>
                  )}
                </div>

                <p className="mt-4 font-display text-3xl font-bold tracking-tight text-[#F3F5F6] tabular-nums">
                  {plan.price}
                </p>
                <p className="mt-1.5 text-sm text-[#9CA0A5]">{plan.summary}</p>

                <ul className="mt-7 space-y-3 border-t border-white/[0.08] pt-6">
                  {plan.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm leading-6 text-[#D8DDE0]">
                      <Check
                        className="mt-1 h-4 w-4 shrink-0 text-[#CFE65A]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-6">
                <p className="mb-5 text-xs leading-5 text-[#9CA0A5]">{plan.note}</p>
                <a
                  href="#contact"
                  className={`inline-flex min-h-[46px] w-full items-center justify-between rounded-full px-5 text-sm font-semibold transition-colors ${
                    plan.featured
                      ? 'bg-[#CFE65A] text-[#0F1215] hover:bg-[#daf06e]'
                      : 'border border-white/15 bg-[#1A1F25] text-[#F3F5F6] hover:border-[#CFE65A]/55 hover:text-[#CFE65A]'
                  }`}
                >
                  <span>{plan.cta}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>

        {/* Agency USD rate strip */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#161A20]/88 px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <strong className="block text-sm font-semibold text-[#F3F5F6]">
              Agencias y trabajo remoto
            </strong>
            <p className="mt-1 text-sm text-[#9CA0A5]">
              Tarifa de referencia en USD: Pack de ganchos (1 cuerpo + 5 aperturas) desde{' '}
              <strong className="font-semibold text-[#F3F5F6] tabular-nums">USD 150</strong> por
              pack. Condiciones por volumen mensual: consultá.
            </p>
          </div>
          <a
            href="#contact"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[#CFE65A] transition-opacity hover:opacity-85"
          >
            <span>Consultar tarifa para agencias</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {/* Collapsible Condiciones */}
        <details className="group mt-6 rounded-xl border border-white/[0.08] bg-[#161A20]/88 transition-colors open:border-[#CFE65A]/30">
          <summary className="flex min-h-[48px] cursor-pointer items-center justify-between gap-4 px-6 py-3.5 text-sm font-medium text-[#F3F5F6] select-none">
            <span>Condiciones de los planes y valores base</span>
            <Plus
              className="h-4 w-4 shrink-0 text-[#CFE65A] transition-transform duration-200 group-open:rotate-45"
              aria-hidden="true"
            />
          </summary>
          <div className="border-t border-white/[0.08] px-6 py-4 text-xs leading-6 text-[#9CA0A5]">
            <p>
              <strong className="font-semibold text-[#F3F5F6]">Condiciones:</strong> Valores base:
              ARS 50.000 por reel 9:16 de producto o servicio. Cada versión incluye armado desde
              fotos reales o generación con IA y edición final. Los planes Inicio y Multiformato no
              incluyen copy ni subtítulos; el Test de ganchos incluye subtítulos dinámicos.
              Imágenes, carruseles o variantes adicionales pueden cotizarse por separado. Duración,
              fidelidad del producto, escenas y revisiones se cotizan al confirmar.
            </p>
          </div>
        </details>
      </div>
    </section>
  );
}
