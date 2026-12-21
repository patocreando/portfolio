import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GALLERY_REELS, SILO_OPENINGS } from '../lib/media';
import { getActiveVideoId, stopAllVideos, subscribePlayClaim } from '../lib/videoCoordinator';
import { PhoneMockup } from './PhoneMockup';
import { PureReel } from './PureReel';

type FilterKey = 'todos' | 'producto' | 'ugc';
type SiloOpeningKey = keyof typeof SILO_OPENINGS;

interface DeckItem {
  readonly id: string;
  readonly shortName: string;
  readonly category: 'producto' | 'ugc';
  readonly categoryLabel: 'Producto' | 'UGC';
  readonly isSilo?: boolean;
  readonly src: string;
  readonly poster: string;
  readonly ariaLabel: string;
}

const FILTERS: readonly { readonly key: FilterKey; readonly label: string }[] = [
  { key: 'todos', label: 'Todos' },
  { key: 'producto', label: 'Producto' },
  { key: 'ugc', label: 'UGC' },
];

function findGalleryReel(id: string) {
  const reel = GALLERY_REELS.find((item) => item.id === id);
  if (!reel) {
    throw new Error(`Missing gallery reel: ${id}`);
  }
  return reel;
}

const MARIANA = findGalleryReel('mariana-ugc');
const PRODUCTO_ESTUDIO = findGalleryReel('producto-web');
const SILO_CAMARA = findGalleryReel('silo-presentacion');
const BEAUTY = findGalleryReel('ugc-beauty');
const RETRATO = findGalleryReel('hyperreal-portrait');

/**
 * Curated 6-piece Interactive Reel Deck (Club del Cóctel excluded; lives exclusively in #case-club).
 */
const DECK_ITEMS: readonly DeckItem[] = [
  {
    id: 'silo-openings-reel',
    shortName: 'SILO',
    category: 'producto',
    categoryLabel: 'Producto',
    isSilo: true,
    src: SILO_OPENINGS.A.src,
    poster: SILO_OPENINGS.A.poster,
    ariaLabel: SILO_OPENINGS.A.ariaLabel,
  },
  {
    id: PRODUCTO_ESTUDIO.id,
    shortName: 'Producto Estudio',
    category: 'producto',
    categoryLabel: 'Producto',
    src: PRODUCTO_ESTUDIO.src,
    poster: PRODUCTO_ESTUDIO.poster,
    ariaLabel: PRODUCTO_ESTUDIO.ariaLabel,
  },
  {
    id: SILO_CAMARA.id,
    shortName: 'SILO Cámara',
    category: 'producto',
    categoryLabel: 'Producto',
    src: SILO_CAMARA.src,
    poster: SILO_CAMARA.poster,
    ariaLabel: SILO_CAMARA.ariaLabel,
  },
  {
    id: MARIANA.id,
    shortName: 'Mariana',
    category: 'ugc',
    categoryLabel: 'UGC',
    src: MARIANA.src,
    poster: MARIANA.poster,
    ariaLabel: MARIANA.ariaLabel,
  },
  {
    id: BEAUTY.id,
    shortName: 'Beauty',
    category: 'ugc',
    categoryLabel: 'UGC',
    src: BEAUTY.src,
    poster: BEAUTY.poster,
    ariaLabel: BEAUTY.ariaLabel,
  },
  {
    id: RETRATO.id,
    shortName: 'Retrato',
    category: 'ugc',
    categoryLabel: 'UGC',
    src: RETRATO.src,
    poster: RETRATO.poster,
    ariaLabel: RETRATO.ariaLabel,
  },
];

function formatIndex(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function ReelsGallerySection() {
  const [filter, setFilter] = useState<FilterKey>('todos');
  const [activeIndex, setActiveIndex] = useState(0);
  const [siloOpening, setSiloOpening] = useState<SiloOpeningKey>('A');
  const [siloPlayToken, setSiloPlayToken] = useState(0);
  const [isDeckHovered, setIsDeckHovered] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(() => Boolean(getActiveVideoId()));

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return subscribePlayClaim((activeId) => {
      setIsVideoPlaying(Boolean(activeId));
    });
  }, []);

  const filteredItems =
    filter === 'todos'
      ? DECK_ITEMS
      : DECK_ITEMS.filter((item) => item.category === filter);

  const total = filteredItems.length;
  const safeIndex = activeIndex % total;
  const activeItem = filteredItems[safeIndex];
  const prevIndex = (safeIndex - 1 + total) % total;
  const nextIndex = (safeIndex + 1) % total;
  const prevItem = filteredItems[prevIndex];
  const nextItem = filteredItems[nextIndex];

  const resolveMedia = (item: DeckItem) => {
    if (item.isSilo) {
      return SILO_OPENINGS[siloOpening];
    }
    return { src: item.src, poster: item.poster, ariaLabel: item.ariaLabel };
  };

  const activeMedia = resolveMedia(activeItem);
  const prevMedia = resolveMedia(prevItem);
  const nextMedia = resolveMedia(nextItem);

  const selectFilter = (nextFilter: FilterKey) => {
    if (nextFilter === filter) return;
    stopAllVideos();
    setFilter(nextFilter);
    setActiveIndex(0);
    setSiloPlayToken(0);
  };

  const selectIndex = (targetIndex: number) => {
    const normalized = ((targetIndex % total) + total) % total;
    if (normalized === safeIndex) return;
    stopAllVideos();
    setActiveIndex(normalized);
    setSiloPlayToken(0);
  };

  const handleSelectSiloOpening = (opening: SiloOpeningKey) => {
    if (opening === siloOpening) return;
    stopAllVideos();
    setSiloOpening(opening);
    setSiloPlayToken((prev) => prev + 1);
  };

  const handleDeckKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectIndex(safeIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectIndex(safeIndex + 1);
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    // Trigger horizontal navigation only for intentional horizontal swipes (preserves vertical scroll)
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) {
        selectIndex(safeIndex + 1);
      } else {
        selectIndex(safeIndex - 1);
      }
    }
  };

  // Auto-slide every 4.5s when idle (pauses on hover, active video, or reduced motion)
  useEffect(() => {
    if (isDeckHovered || isVideoPlaying || total <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActiveIndex((prev) => (prev + 1) % total);
      setSiloPlayToken(0);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [isDeckHovered, isVideoPlaying, total]);

  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      onKeyDown={handleDeckKeyDown}
      className="scroll-mt-20 border-t border-white/[0.06] bg-[#0F1215]/52 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        {/* Clean top bar: heading + 3 minimalist filter pills */}
        <div className="mx-auto flex max-w-[980px] flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#9CA0A5] uppercase">
              Proyectos
            </p>
            <h2
              id="projects-heading"
              className="mt-2 font-display text-[clamp(1.85rem,3.6vw,2.9rem)] leading-[1.05] font-semibold tracking-[-0.04em] text-[#F3F5F6]"
            >
              Piezas en 9:16.
            </h2>
          </div>

          <div
            role="group"
            aria-label="Filtrar piezas por categoría"
            className="inline-flex items-center gap-2 self-start sm:self-auto"
          >
            {FILTERS.map((item) => {
              const isActive = filter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectFilter(item.key)}
                  aria-pressed={isActive}
                  className={`inline-flex min-h-[38px] items-center rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFE65A] ${
                    isActive
                      ? 'bg-[#CFE65A] text-[#0F1215]'
                      : 'bg-[#24282D] text-[#9CA0A5] hover:text-[#F3F5F6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Reel Deck Stage */}
        <div
          tabIndex={0}
          aria-roledescription="carrusel"
          aria-label="Escenario interactivo de reels en 9:16"
          onMouseEnter={() => setIsDeckHovered(true)}
          onMouseLeave={() => setIsDeckHovered(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative mx-auto mt-10 max-w-[1040px] outline-none focus-visible:ring-1 focus-visible:ring-[#CFE65A]/45 focus-visible:rounded-3xl lg:mt-12"
        >
          <div className="flex items-center justify-center gap-3 sm:gap-5 lg:gap-8">
            {/* Previous control (>= 44px tap target) */}
            <button
              type="button"
              onClick={() => selectIndex(safeIndex - 1)}
              aria-label="Pieza anterior"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#161A20] text-[#F3F5F6] transition-colors hover:border-[#CFE65A]/60 hover:text-[#CFE65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFE65A]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Desktop left preview mockup (poster-only, NEVER mounts <video>) */}
            {total > 1 && (
              <div className="hidden items-center justify-center md:flex">
                <button
                  type="button"
                  onClick={() => selectIndex(prevIndex)}
                  aria-label={`Ver ${prevItem.shortName}`}
                  className="cursor-pointer rounded-[40px] opacity-45 scale-[0.84] transition-opacity duration-200 hover:opacity-80 focus-visible:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CFE65A]"
                >
                  <PhoneMockup sizeClass="w-[210px] lg:w-[235px]">
                    <img
                      src={prevMedia.poster}
                      alt={prevMedia.ariaLabel}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="block h-full w-full object-cover"
                    />
                  </PhoneMockup>
                </button>
              </div>
            )}

            {/* Center active PhoneMockup (ZERO transform/filter/backdrop-filter on any ancestor) */}
            <div key={activeItem.id} className="animate-reel-slide flex flex-col items-center">
              <PhoneMockup>
                <PureReel
                  key={activeItem.id}
                  id={activeItem.id}
                  src={activeMedia.src}
                  poster={activeMedia.poster}
                  ariaLabel={activeMedia.ariaLabel}
                  framed
                  playRequestToken={activeItem.isSilo ? siloPlayToken : 0}
                />
              </PhoneMockup>
            </div>

            {/* Desktop right preview mockup (poster-only, NEVER mounts <video>) */}
            {total > 1 && (
              <div className="hidden items-center justify-center md:flex">
                <button
                  type="button"
                  onClick={() => selectIndex(nextIndex)}
                  aria-label={`Ver ${nextItem.shortName}`}
                  className="cursor-pointer rounded-[40px] opacity-45 scale-[0.84] transition-opacity duration-200 hover:opacity-80 focus-visible:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CFE65A]"
                >
                  <PhoneMockup sizeClass="w-[210px] lg:w-[235px]">
                    <img
                      src={nextMedia.poster}
                      alt={nextMedia.ariaLabel}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="block h-full w-full object-cover"
                    />
                  </PhoneMockup>
                </button>
              </div>
            )}

            {/* Next control (>= 44px tap target) */}
            <button
              type="button"
              onClick={() => selectIndex(safeIndex + 1)}
              aria-label="Pieza siguiente"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#161A20] text-[#F3F5F6] transition-colors hover:border-[#CFE65A]/60 hover:text-[#CFE65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFE65A]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Integrated SILO hook segmented toggle (only visible when SILO is centered) */}
          {activeItem.isSilo && (
            <div className="mt-5 flex justify-center">
              <div
                role="group"
                aria-label="Comparar aperturas de SILO"
                className="inline-flex items-center rounded-full border border-white/[0.1] bg-[#161A20] p-1"
              >
                {(['A', 'B'] as const).map((key) => {
                  const selected = siloOpening === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectSiloOpening(key)}
                      aria-pressed={selected}
                      className={`inline-flex min-h-[34px] items-center rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFE65A] ${
                        selected
                          ? 'bg-[#CFE65A] text-[#0F1215]'
                          : 'bg-transparent text-[#9CA0A5] hover:text-[#F3F5F6]'
                      }`}
                    >
                      {`Apertura ${key}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Discreet piece label + counter */}
          <div
            aria-live="polite"
            className="mt-6 flex items-center justify-center gap-3 text-xs text-[#9CA0A5]"
          >
            <span className="font-mono font-semibold tabular-nums text-[#CFE65A]">
              {formatIndex(safeIndex)} / {formatIndex(total - 1)}
            </span>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-[#F3F5F6]">{activeItem.shortName}</span>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <span>{activeItem.categoryLabel}</span>
          </div>

          {/* Bottom quick-navigation dock (9:16 poster thumbnails only) */}
          <div
            role="group"
            aria-label="Miniaturas de piezas"
            className="mt-4 flex items-center justify-center gap-2.5 overflow-x-auto py-1"
          >
            {filteredItems.map((item, idx) => {
              const isCurrent = idx === safeIndex;
              const thumbPoster = item.isSilo ? SILO_OPENINGS[siloOpening].poster : item.poster;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectIndex(idx)}
                  aria-label={`Seleccionar ${item.shortName}`}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={`h-16 w-11 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-[#090B0E] transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFE65A] ${
                    isCurrent
                      ? 'border-[#CFE65A] opacity-100 ring-1 ring-[#CFE65A]/45'
                      : 'border-white/[0.12] opacity-55 hover:opacity-90'
                  }`}
                >
                  <img
                    src={thumbPoster}
                    alt={item.shortName}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="block h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
