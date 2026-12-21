import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { BRAND_ASSETS } from '../lib/media';

const NAV_LINKS = [
  { href: '#projects', id: 'projects', label: 'Proyectos' },
  { href: '#case-club', id: 'case-club', label: 'Club del Cóctel' },
  { href: '#agencias', id: 'agencias', label: 'Agencias' },
  { href: '#launchOffer', id: 'launchOffer', label: 'Planes' },
] as const;

const OBSERVED_SECTION_IDS = [
  'top',
  'agencias',
  'projects',
  'case-club',
  'launchOffer',
  'contact',
] as const;

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  // Track which section is currently in view via IntersectionObserver (zero scroll re-renders)
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

    const visibleRatios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id;
          if (!id) continue;
          if (entry.isIntersecting) {
            visibleRatios.set(id, entry.intersectionRatio);
          } else {
            visibleRatios.delete(id);
          }
        }

        if (visibleRatios.size === 0) return;

        let bestId = '';
        let bestRatio = -1;
        for (const [id, ratio] of visibleRatios.entries()) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }

        setActiveSection(bestId === 'top' ? '' : bestId);
      },
      {
        rootMargin: '-28% 0px -50% 0px',
        threshold: [0, 0.12, 0.3, 0.55],
      },
    );

    const elements: HTMLElement[] = [];
    for (const id of OBSERVED_SECTION_IDS) {
      const el = document.getElementById(id);
      if (el) {
        observer.observe(el);
        elements.push(el);
      }
    }

    return () => {
      for (const el of elements) {
        observer.unobserve(el);
      }
      observer.disconnect();
    };
  }, []);

  const isContactActive = activeSection === 'contact';

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#0F1215]/95">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6 lg:h-[72px]">
        {/* Zone 1: Brand mark */}
        <a
          href="#top"
          aria-label="Pato Creando, volver al principio"
          className="inline-flex shrink-0 items-center whitespace-nowrap font-display text-base font-bold tracking-tight text-[#F3F5F6] transition-colors hover:text-[#CFE65A]"
        >
          {!logoFailed ? (
            <img
              src={BRAND_ASSETS.logo}
              alt="Pato Creando"
              width={124}
              height={48}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="h-8 w-auto object-contain"
            />
          ) : (
            <span>Pato Creando</span>
          )}
        </a>

        {/* Zone 2: Navigation links with active section indicator */}
        <nav aria-label="Secciones del portfolio" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors ${
                  isActive ? 'text-[#F3F5F6]' : 'text-[#9CA0A5] hover:text-[#F3F5F6]'
                }`}
              >
                <span>{link.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-1 h-[2px] rounded-full bg-[#CFE65A] transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex shrink-0 items-center gap-3">
          <a
            href="#contact"
            aria-current={isContactActive ? 'location' : undefined}
            className={`hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-xs font-semibold transition-colors md:inline-flex ${
              isContactActive
                ? 'bg-[#CFE65A] text-[#0F1215]'
                : 'bg-[#F3F5F6] text-[#0F1215] hover:bg-[#CFE65A]'
            }`}
          >
            <span>Hablemos</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#181C21] text-[#F3F5F6] md:hidden"
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-panel"
          aria-label="Secciones del portfolio en móvil"
          className="border-t border-white/[0.08] bg-[#0F1215] px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-[44px] items-center justify-between text-sm font-medium transition-colors ${
                    isActive ? 'text-[#CFE65A]' : 'text-[#F3F5F6] hover:text-[#CFE65A]'
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#CFE65A]"
                    />
                  )}
                </a>
              );
            })}
            <a
              href="#contact"
              aria-current={isContactActive ? 'location' : undefined}
              onClick={() => setMenuOpen(false)}
              className="mt-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#CFE65A] px-5 text-sm font-semibold text-[#0F1215]"
            >
              <span>Hablemos</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
