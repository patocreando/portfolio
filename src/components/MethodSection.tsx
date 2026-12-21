const STEPS = [
  {
    number: '01',
    title: 'Brief',
    summary: 'Objetivo, producto, público y piezas.',
    detail:
      'Definimos qué querés comunicar, qué producto hay que mostrar, qué estética buscás y dónde vas a usar las piezas.',
  },
  {
    number: '02',
    title: 'Propuesta',
    summary: 'Concepto, referencias y mapa de tomas.',
    detail:
      'Preparamos un panel visual con la idea, las escenas y los ganchos a producir, y empezamos recién cuando aprobás la propuesta.',
  },
  {
    number: '03',
    title: 'Entrega',
    summary: 'Montaje, audio y archivos finales.',
    detail: 'Recibís los archivos en 9:16 listos para subir, nombrados por variante.',
  },
] as const;

export function MethodSection() {
  return (
    <section
      id="method"
      aria-labelledby="method-heading"
      className="scroll-mt-20 border-t border-white/[0.06] bg-[#0F1215]/74 py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.14em] text-[#9CA0A5] uppercase">
            Colaboración
          </p>
          <h2
            id="method-heading"
            className="mt-3 font-display text-[clamp(2rem,3.8vw,3.1rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-[#F3F5F6]"
          >
            De la consulta a los archivos finales,{' '}
            <span className="text-[#9CA0A5]">en tres pasos.</span>
          </h2>
        </div>

        <ol className="mt-14 grid grid-cols-1 gap-8 border-t border-white/[0.08] pt-10 md:grid-cols-3 md:gap-10">
          {STEPS.map((step) => (
            <li key={step.number} className="flex flex-col">
              <span className="font-display text-xs font-semibold tracking-[0.14em] text-[#CFE65A] tabular-nums">
                {step.number}
              </span>
              <h3 className="mt-3 font-display text-xl font-semibold text-[#F3F5F6]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm font-medium text-[#D8DDE0]">{step.summary}</p>
              <p className="mt-3 text-sm leading-6 text-[#9CA0A5]">{step.detail}</p>
            </li>
          ))}
        </ol>

        <p className="mt-12 border-t border-white/[0.08] pt-6 text-xs text-[#9CA0A5]">
          Condiciones por escrito <span className="mx-2 text-[#CFE65A]" aria-hidden="true">·</span>
          Reserva 50% al iniciar / 50% contra entrega.
        </p>
      </div>
    </section>
  );
}
