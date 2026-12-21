import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { ArrowUpRight, Maximize2, X } from 'lucide-react';
import { CLUB_CASE_MEDIA } from '../lib/media';
import { stopAllVideos } from '../lib/videoCoordinator';
import { PhoneMockup } from './PhoneMockup';
import { PureReel } from './PureReel';

interface StageItem {
  readonly id: string;
  readonly number: string;
  readonly title: string;
  readonly subtitle: string;
  readonly criterionTitle: string;
  readonly criterionBody: string;
  readonly stageCaption: string;
}

interface LightboxAsset {
  readonly src: string;
  readonly label: string;
  readonly caption: string;
}

const STAGES: readonly StageItem[] = [
  {
    id: 'propuesta',
    number: '01',
    title: 'Propuesta visual',
    subtitle: 'Personaje · Escenario · Anclas',
    criterionTitle: 'Definir antes de generar.',
    criterionBody:
      'El personaje, su vestuario y la cocina funcionan como referencia común para construir las escenas.',
    stageCaption: 'Imágenes ancla aprobadas antes de pasar a generación en movimiento.',
  },
  {
    id: 'produccion',
    number: '02',
    title: 'Producción',
    subtitle: 'De imagen a movimiento',
    criterionTitle: 'Dar movimiento a la identidad.',
    criterionBody:
      'La escena se produce siguiendo esa guía visual sin perder rasgos, vestuario ni ambientación.',
    stageCaption: 'Escena generada en 9:16 respetando rasgos, vestuario e iluminación de ancla.',
  },
  {
    id: 'edicion',
    number: '03',
    title: 'Edición',
    subtitle: 'Planos · Ritmo · Audio',
    criterionTitle: 'Construir el ritmo.',
    criterionBody:
      'Selección de planos, cortes dinámicos y mezcla de voz antes de exportar.',
    stageCaption: 'Monitor de planos seleccionados y pista de voz sincronizada al corte.',
  },
  {
    id: 'archivo-final',
    number: '04',
    title: 'Archivo final',
    subtitle: 'Reel terminado · Audio original',
    criterionTitle: 'Ver la pieza completa.',
    criterionBody:
      'Audio original y continuidad visual preservados en la exportación final 9:16.',
    stageCaption: 'Pieza final 9:16 (33,8 s) lista para publicación y pauta.',
  },
];

const RAIL_SCALE_CLASSES = [
  'scale-y-[0.25]',
  'scale-y-[0.5]',
  'scale-y-[0.75]',
  'scale-y-100',
] as const;

const WAVEFORM_BAR_CLASSES = [
  'h-2',
  'h-4',
  'h-3',
  'h-6',
  'h-5',
  'h-7',
  'h-4',
  'h-3',
  'h-6',
  'h-8',
  'h-5',
  'h-4',
  'h-7',
  'h-6',
  'h-3',
  'h-5',
  'h-7',
  'h-4',
  'h-6',
  'h-3',
  'h-5',
  'h-4',
  'h-2',
  'h-4',
] as const;

const EDIT_SHOTS = [
  {
    id: 'shot-01',
    label: 'Plano 01 · Apertura',
    timecode: '00:00:02',
    src: CLUB_CASE_MEDIA.edit.shot01,
    alt: 'Club del Cóctel: plano de apertura en edición',
  },
  {
    id: 'shot-03',
    label: 'Plano 03 · Cierre en barra',
    timecode: '00:00:18',
    src: CLUB_CASE_MEDIA.edit.shot03,
    alt: 'Club del Cóctel: plano en barra durante la edición',
  },
] as const;

const ANCHOR_ITEMS: readonly LightboxAsset[] = [
  {
    src: CLUB_CASE_MEDIA.proposal.characterSheet,
    label: 'Personaje / Tres ángulos',
    caption: 'Hoja de personaje en tres vistas para sostener rostro, cabello y vestuario en cada toma.',
  },
  {
    src: CLUB_CASE_MEDIA.proposal.kitchenAnchor,
    label: 'Escenario / Imagen ancla',
    caption: 'Cocina y barra definidas como ancla de luz, color y utilería para toda la pieza.',
  },
];

export function ClubCaseSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedShotIndex, setSelectedShotIndex] = useState(0);
  const [lightboxAsset, setLightboxAsset] = useState<LightboxAsset | null>(null);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const activeStage = STAGES[activeIndex];
  const activeShot = EDIT_SHOTS[selectedShotIndex];

  const selectStage = (nextIndex: number) => {
    if (nextIndex === activeIndex) return;
    stopAllVideos();
    setActiveIndex(nextIndex);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const total = STAGES.length;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (activeIndex + 1) % total;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (activeIndex - 1 + total) % total;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = total - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    selectStage(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (lightboxAsset && !dialog.open) {
      dialog.showModal();
    } else if (!lightboxAsset && dialog.open) {
      dialog.close();
    }
  }, [lightboxAsset]);

  const closeLightbox = () => {
    setLightboxAsset(null);
  };

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      closeLightbox();
    }
  };

  return (
    <section
      id="case-club"
      aria-labelledby="case-club-title"
      className="scroll-mt-20 border-t border-white/[0.08] bg-[#0F1215]/68 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        {/* Sober editorial header */}
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#CFE65A]">
            CASO DE ESTUDIO
          </p>
          <h2
            id="case-club-title"
            className="mt-4 font-display text-3xl font-bold leading-[1.08] tracking-[-0.025em] text-[#F3F5F6] sm:text-4xl lg:text-[2.625rem]"
          >
            Del primer ancla al montaje final.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#9CA0A5]">
            Del personaje y la cocina definidos en imágenes ancla a la generación, la edición con
            audio y el reel final. Un caso de continuidad visual de principio a fin.
          </p>
          <p className="mt-6 border-t border-white/[0.08] pt-4 text-xs tracking-[0.12em] uppercase text-[#9CA0A5]">
            <span className="font-semibold text-[#F3F5F6]">PROYECTO / 01</span>
            <span className="mx-2 text-white/25" aria-hidden="true">
              ·
            </span>
            <span>Club del Cóctel</span>
            <span className="mx-2 text-white/25" aria-hidden="true">
              ·
            </span>
            <span>9:16</span>
            <span className="mx-2 text-white/25" aria-hidden="true">
              ·
            </span>
            <span>33,8 s</span>
            <span className="mx-2 text-white/25" aria-hidden="true">
              ·
            </span>
            <span>4 etapas</span>
          </p>
        </div>

        {/* Two balanced columns: left visual stage, right interactive 4-stage flow */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-start lg:gap-14">
          {/* Left column: Visual stage */}
          <div
            role="tabpanel"
            id={`club-panel-${activeStage.id}`}
            aria-labelledby={`club-tab-${activeStage.id}`}
            className="mx-auto w-full max-w-[300px]"
          >
            {activeIndex === 0 && (
              <div className="flex flex-col gap-3">
                {ANCHOR_ITEMS.map((item) => (
                  <figure
                    key={item.label}
                    className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#14181D]"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0F1215]">
                      <img
                        src={item.src}
                        alt={item.label}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <figcaption className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                      <span className="text-xs font-medium text-[#F3F5F6]">{item.label}</span>
                      <button
                        type="button"
                        onClick={() => setLightboxAsset(item)}
                        className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#CFE65A] transition-colors hover:text-[#F3F5F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFE65A]"
                      >
                        <span>Ampliar</span>
                        <Maximize2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            {activeIndex === 1 && (
              <PhoneMockup sizeClass="w-full max-w-[285px]" className="mx-auto">
                <PureReel
                  key="club-prod"
                  id={CLUB_CASE_MEDIA.production.id}
                  src={CLUB_CASE_MEDIA.production.src}
                  poster={CLUB_CASE_MEDIA.production.poster}
                  ariaLabel={CLUB_CASE_MEDIA.production.ariaLabel}
                  framed
                />
              </PhoneMockup>
            )}

            {activeIndex === 2 && (
              <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#14181D]">
                {/* Monitor */}
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0F1215]">
                  <img
                    src={activeShot.src}
                    alt={activeShot.alt}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#0F1215] px-3 py-2 text-[11px] text-[#9CA0A5]">
                    <span className="font-medium text-[#F3F5F6]">{activeShot.label}</span>
                    <span className="font-mono tabular-nums text-[#CFE65A]">
                      {activeShot.timecode}
                    </span>
                  </div>
                </div>

                {/* 2-frame filmstrip */}
                <div className="grid grid-cols-2 gap-2 border-t border-white/[0.08] bg-[#14181D] p-3">
                  {EDIT_SHOTS.map((shot, idx) => {
                    const isSelected = idx === selectedShotIndex;
                    return (
                      <button
                        key={shot.id}
                        type="button"
                        onClick={() => setSelectedShotIndex(idx)}
                        aria-pressed={isSelected}
                        className={`overflow-hidden rounded-lg border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFE65A] ${
                          isSelected
                            ? 'border-[#CFE65A]'
                            : 'border-white/[0.1] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden bg-[#0F1215]">
                          <img
                            src={shot.src}
                            alt={shot.alt}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="block truncate px-2 py-1 text-[10px] font-medium text-[#9CA0A5]">
                          {shot.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Minimalist audio rhythm bars in #CFE65A */}
                <div className="border-t border-white/[0.08] bg-[#0F1215] px-3.5 py-3">
                  <div className="flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-[#9CA0A5]">
                    <span>Pista de voz · Ritmo</span>
                    <span className="font-mono tabular-nums text-[#CFE65A]">-14 LUFS</span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="mt-2.5 flex h-9 items-end justify-between gap-1"
                  >
                    {WAVEFORM_BAR_CLASSES.map((heightClass, barIdx) => (
                      <span
                        key={barIdx}
                        className={`w-1 rounded-full ${heightClass} ${
                          barIdx % 3 === 0 ? 'bg-[#CFE65A]' : 'bg-[#CFE65A]/55'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeIndex === 3 && (
              <PhoneMockup sizeClass="w-full max-w-[285px]" className="mx-auto">
                <PureReel
                  key="club-final"
                  id={CLUB_CASE_MEDIA.final.id}
                  src={CLUB_CASE_MEDIA.final.src}
                  poster={CLUB_CASE_MEDIA.final.poster}
                  ariaLabel={CLUB_CASE_MEDIA.final.ariaLabel}
                  framed
                />
              </PhoneMockup>
            )}

            {/* Concise stage description bar */}
            <div
              aria-live="polite"
              className="mt-3.5 border-t border-white/[0.08] pt-3 text-xs leading-relaxed text-[#9CA0A5]"
            >
              <span className="mr-2 font-mono font-semibold text-[#CFE65A]">
                {activeStage.number}
              </span>
              <span>{activeStage.stageCaption}</span>
            </div>
          </div>

          {/* Right column: 4-stage interactive flow */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <span className="text-xs font-semibold tracking-[0.16em] uppercase text-[#9CA0A5]">
                Etapas del caso
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#CFE65A]">
                {activeStage.number} / 04
              </span>
            </div>

            {/* Tablist with continuous #CFE65A vertical progress rail */}
            <div className="relative mt-5 pl-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-1.5 w-[2px] bg-white/[0.1]"
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-1 bottom-1 left-1.5 w-[2px] origin-top bg-[#CFE65A] transition-transform duration-300 ${RAIL_SCALE_CLASSES[activeIndex]}`}
              />

              <div
                role="tablist"
                aria-label="Etapas del caso Club del Cóctel"
                aria-orientation="vertical"
                onKeyDown={handleTabKeyDown}
                className="flex flex-col gap-2"
              >
                {STAGES.map((stage, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={stage.id}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      id={`club-tab-${stage.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls={`club-panel-${stage.id}`}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => selectStage(idx)}
                      className={`group flex w-full items-baseline justify-between gap-4 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFE65A] ${
                        isActive
                          ? 'border-[#CFE65A]/45 bg-[#181C21]'
                          : 'border-white/[0.06] bg-transparent hover:border-white/[0.14] hover:bg-[#14181D]'
                      }`}
                    >
                      <div className="flex items-baseline gap-3.5">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums transition-colors ${
                            isActive
                              ? 'text-[#CFE65A]'
                              : 'text-[#9CA0A5] group-hover:text-[#F3F5F6]'
                          }`}
                        >
                          {stage.number}
                        </span>
                        <div>
                          <span
                            className={`block font-display text-base font-semibold transition-colors ${
                              isActive
                                ? 'text-[#F3F5F6]'
                                : 'text-[#9CA0A5] group-hover:text-[#F3F5F6]'
                            }`}
                          >
                            {stage.title}
                          </span>
                          <span className="mt-0.5 block text-xs text-[#9CA0A5]">
                            {stage.subtitle}
                          </span>
                        </div>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                          isActive ? 'bg-[#CFE65A]' : 'bg-white/15 group-hover:bg-white/35'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active stage criterion */}
            <div className="mt-7 border-t border-white/[0.08] pt-6">
              <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#9CA0A5]">
                Criterio de etapa
              </p>
              <h3 className="mt-2 font-display text-xl font-bold tracking-[-0.015em] text-[#F3F5F6]">
                {activeStage.criterionTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9CA0A5]">
                {activeStage.criterionBody}
              </p>
            </div>

            {/* Clean unboxed tags + CTA */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6">
              <p className="text-xs tracking-[0.12em] uppercase text-[#9CA0A5]">
                Personaje
                <span className="mx-2 text-white/25" aria-hidden="true">
                  ·
                </span>
                Escenario
                <span className="mx-2 text-white/25" aria-hidden="true">
                  ·
                </span>
                Continuidad
              </p>

              <a
                href="#contact"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#CFE65A] px-5 text-xs font-semibold text-[#0F1215] transition-colors hover:bg-[#dceea1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFE65A]"
              >
                <span>Hablemos de tu proyecto</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Native <dialog> lightbox for Stage 01 anchor images */}
      <dialog
        ref={dialogRef}
        onCancel={closeLightbox}
        onClick={handleDialogClick}
        aria-label={lightboxAsset ? lightboxAsset.label : 'Vista ampliada de imagen ancla'}
        className="m-auto w-[min(92vw,760px)] overflow-hidden rounded-2xl border border-white/[0.14] bg-[#14181D] p-0 text-[#F3F5F6] backdrop:bg-black/85"
      >
        {lightboxAsset && (
          <div>
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
              <span className="font-display text-sm font-semibold text-[#F3F5F6]">
                {lightboxAsset.label}
              </span>
              <button
                type="button"
                onClick={closeLightbox}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] px-3 py-1.5 text-xs font-medium text-[#F3F5F6] transition-colors hover:border-[#CFE65A] hover:text-[#CFE65A]"
              >
                <span>Cerrar</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="bg-[#0F1215] p-4">
              <img
                src={lightboxAsset.src}
                alt={lightboxAsset.label}
                referrerPolicy="no-referrer"
                className="mx-auto max-h-[70svh] w-auto rounded-xl object-contain"
              />
            </div>
            <p className="border-t border-white/[0.08] px-5 py-3.5 text-xs leading-relaxed text-[#9CA0A5]">
              {lightboxAsset.caption}
            </p>
          </div>
        )}
      </dialog>
    </section>
  );
}
