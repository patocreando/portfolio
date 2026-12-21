import { ArrowRight, Check } from 'lucide-react';

const DELIVERABLES = [
  {
    title: 'Archivos limpios en 9:16.',
    detail: 'Sin marca de agua y sin mi nombre. Nombrados por variante.',
  },
  {
    title: 'NDA opcional.',
    detail: 'Lo firmamos antes de recibir el brief si lo necesitás.',
  },
  {
    title: 'Entrega en 3 a 5 días hábiles por pack.',
    detail: 'Mismo formato y cadencia en cada lote.',
  },
  {
    title: 'Piloto con un solo cliente.',
    detail: 'Arrancamos con un pack pago para una cuenta tuya y, si funciona, escalamos.',
  },
] as const;

export function AgenciesSection() {
  return (
    <section
      id="agencias"
      aria-labelledby="agencias-heading"
      className="scroll-mt-20 border-t border-white/[0.06] bg-[#0F1215]/72 py-24 lg:py-28"
    >
      <div className="mx-auto grid max-w-[1200px] gap-12 px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] text-[#9CA0A5] uppercase">
            Para agencias y media buyers
          </p>
          <h2
            id="agencias-heading"
            className="mt-4 font-display text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-[#F3F5F6]"
          >
            Producción de aperturas en marca blanca.
          </h2>
          <p className="mt-5 max-w-xl text-[15px] leading-7 text-[#9CA0A5]">
            Cuando un ángulo empieza a funcionar, el cuello de botella es tener aperturas nuevas a
            tiempo. Me pasás el brief, el ángulo y las fotos del producto, y te devuelvo las
            variantes para subir directo a la cuenta de tu cliente.
          </p>

          <a
            href="#contact"
            className="mt-8 inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-[#1B2026] px-6 text-sm font-semibold text-[#F3F5F6] transition-colors hover:border-[#CFE65A]/60 hover:text-[#CFE65A]"
          >
            <span>Pedir un pack para un cliente tuyo</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="border-t border-white/[0.08] lg:border-t-0">
          <ul className="divide-y divide-white/[0.08]">
            {DELIVERABLES.map((item) => (
              <li key={item.title} className="flex items-start gap-4 py-5 first:pt-6 lg:first:pt-0">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#CFE65A]/30 bg-[#CFE65A]/10 text-[#CFE65A]">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm font-semibold text-[#F3F5F6]">
                    {item.title}
                  </strong>
                  <span className="mt-1 block text-sm leading-6 text-[#9CA0A5]">{item.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
