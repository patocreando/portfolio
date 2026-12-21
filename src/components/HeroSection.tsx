import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { HERO_REEL } from '../lib/media';
import {
  claimVideoPlayback,
  getActiveVideoId,
  releaseVideoPlayback,
  subscribePlayClaim,
  updateVideoAudio,
} from '../lib/videoCoordinator';
import { PhoneMockup } from './PhoneMockup';

export function HeroSection() {
  const heroRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inViewRef = useRef(true);

  const [isAudioOn, setIsAudioOn] = useState(false);

  const pauseAndMuteHero = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    if (!video.paused) {
      try {
        video.pause();
      } catch {
        // Ignore teardown pause errors
      }
    }
    setIsAudioOn(false);
    releaseVideoPlayback(HERO_REEL.id);
  }, []);

  const resumeHeroMuted = useCallback(() => {
    const video = videoRef.current;
    if (!video || document.hidden || !inViewRef.current) return;
    if (getActiveVideoId() && getActiveVideoId() !== HERO_REEL.id) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    video.muted = true;
    setIsAudioOn(false);
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }, []);

  // Initial muted autoplay (respecting prefers-reduced-motion)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.pause();
      return;
    }
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }, []);

  // Pause immediately when any other video claims playback
  useEffect(() => {
    return subscribePlayClaim((activeId) => {
      if (activeId && activeId !== HERO_REEL.id) {
        pauseAndMuteHero();
      }
    });
  }, [pauseAndMuteHero]);

  // Pause when Hero exits viewport; resume muted on return if no other reel is playing
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl || !('IntersectionObserver' in window)) return;

    let leftViewport = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        inViewRef.current = visible;
        if (!visible) {
          leftViewport = true;
          pauseAndMuteHero();
        } else if (leftViewport) {
          leftViewport = false;
          resumeHeroMuted();
        }
      },
      { threshold: 0.08 },
    );

    observer.observe(heroEl);
    return () => observer.disconnect();
  }, [pauseAndMuteHero, resumeHeroMuted]);

  // Pause when browser tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        pauseAndMuteHero();
      } else {
        resumeHeroMuted();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [pauseAndMuteHero, resumeHeroMuted]);

  const handleToggleSound = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.muted || video.paused) {
      claimVideoPlayback(HERO_REEL.id, true);
      video.muted = false;
      const p = video.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          setIsAudioOn(!video.muted && !video.paused);
          updateVideoAudio(HERO_REEL.id, !video.muted && !video.paused);
        }).catch(() => {
          video.muted = true;
          setIsAudioOn(false);
          updateVideoAudio(HERO_REEL.id, false);
          video.play().catch(() => {});
        });
      }
    } else {
      video.muted = true;
      setIsAudioOn(false);
      updateVideoAudio(HERO_REEL.id, false);
    }
  };

  return (
    <section
      id="top"
      ref={heroRef}
      className="relative min-h-fit bg-transparent md:min-h-[170svh]"
    >
      <div className="relative flex items-center overflow-x-clip pt-24 pb-16 md:sticky md:top-0 md:h-[100svh] md:pt-20 md:pb-6">
        <div className="relative z-10 mx-auto grid w-full max-w-[1200px] items-center gap-10 px-6 md:grid-cols-[1.12fr_0.88fr] lg:gap-16">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] text-[#9CA0A5] uppercase">
              Variantes de anuncios para Meta y TikTok Ads
            </p>

            <h1 className="mt-4 font-display text-[clamp(2.25rem,4.6vw,3.95rem)] leading-[1.03] font-semibold tracking-[-0.04em] text-[#F3F5F6]">
              Un anuncio base y varias aperturas,{' '}
              <span className="text-[#9CA0A5]">para testear qué frena el scroll.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[15px] leading-7 text-[#9CA0A5] sm:text-base">
              Parto de fotos reales de tu producto, así el envase y la etiqueta salen fieles al
              original. Te entrego tu anuncio en 9:16 con ganchos distintos en los primeros 3
              segundos, listo para subir a Meta y TikTok Ads.
            </p>

            <p className="mt-5 text-xs leading-6 text-[#9CA0A5]/90 sm:text-[13px]">
              <span>Envase y etiqueta fieles</span>
              <span className="mx-2 text-[#CFE65A]" aria-hidden="true">·</span>
              <span>Formato 9:16 listo para subir</span>
              <span className="mx-2 text-[#CFE65A]" aria-hidden="true">·</span>
              <span>Entrega en 3 a 5 días hábiles</span>
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a
                href="#contact"
                className="inline-flex min-h-[48px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#CFE65A] px-6 text-sm font-semibold text-[#0F1215] transition-colors hover:bg-[#daf06e]"
              >
                <span>Armar mi primer test de ganchos</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href="#projects"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#F3F5F6] transition-colors hover:text-[#CFE65A]"
              >
                <span>Ver proyectos</span>
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Live 9:16 Hero Showreel inside minimalist PhoneMockup */}
          <div className="mx-auto flex justify-center md:mr-0 md:ml-auto">
            <PhoneMockup sizeClass="w-[min(275px,76vw,38svh)] sm:w-[min(290px,39svh)] lg:w-[min(305px,40svh)]">
              <video
                ref={videoRef}
                src={HERO_REEL.src}
                poster={HERO_REEL.poster}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-label={HERO_REEL.ariaLabel}
                onClick={handleToggleSound}
                className="block h-full w-full cursor-pointer object-cover"
              />
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleToggleSound();
                }}
                aria-pressed={isAudioOn}
                aria-label={isAudioOn ? 'Silenciar Showreel' : 'Activar sonido del Showreel'}
                className={`absolute right-3 bottom-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                  isAudioOn
                    ? 'border-[#CFE65A]/65 bg-black/75 text-[#CFE65A]'
                    : 'border-white/15 bg-black/60 text-[#F3F5F6] hover:border-[#CFE65A]/50'
                }`}
              >
                {isAudioOn ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </PhoneMockup>
          </div>
        </div>
      </div>
    </section>
  );
}
