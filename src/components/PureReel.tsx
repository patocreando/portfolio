import { useCallback, useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import {
  claimVideoPlayback,
  releaseVideoPlayback,
  subscribePlayClaim,
  updateVideoAudio,
} from '../lib/videoCoordinator';

interface PureReelProps {
  id: string;
  src: string;
  poster: string;
  ariaLabel: string;
  maxWidthClass?: string;
  /** When true, fills its parent PhoneMockup viewport cleanly without outer borders/radius. */
  framed?: boolean;
  /** Incrementing token triggered by explicit user action (e.g., SILO A/B switch) to start playback immediately. */
  playRequestToken?: number;
}

/**
 * Pure 9:16 video surface for Android/iOS stability:
 * - Zero cards, zero copy, zero badges, zero backdrop-filter/transform on ancestors.
 * - Renders only poster + subtle Play icon at rest; mounts <video> on tap/click
 *   and cleanly unmounts it on pause, scroll-out, or when another video starts
 *   so strictly 1 video decoder exists at any time.
 */
export function PureReel({
  id,
  src,
  poster,
  ariaLabel,
  maxWidthClass = 'max-w-[240px]',
  framed = false,
  playRequestToken = 0,
}: PureReelProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const prevSrcRef = useRef(src);
  const prevPlayTokenRef = useRef(playRequestToken);

  const [isActive, setIsActive] = useState(false);

  const stopAndUnmount = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        // Ignore browser teardown errors
      }
    }
    setIsActive(false);
    releaseVideoPlayback(id);
  }, [id]);

  // Cleanly handle src change or explicit live comparison restart (e.g., SILO Apertura A <-> B)
  useEffect(() => {
    const srcChanged = prevSrcRef.current !== src;
    const tokenChanged = prevPlayTokenRef.current !== playRequestToken;
    prevSrcRef.current = src;
    prevPlayTokenRef.current = playRequestToken;

    if (!srcChanged && !tokenChanged) return;

    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
      } catch {
        // Ignore pause errors during switch
      }
    }

    if (tokenChanged && playRequestToken > 0) {
      claimVideoPlayback(id, true);
      setIsActive(true);
      return;
    }

    stopAndUnmount();
  }, [id, playRequestToken, src, stopAndUnmount]);

  // Release decoder cleanly on component unmount
  useEffect(() => {
    return () => {
      releaseVideoPlayback(id);
    };
  }, [id]);

  // Immediately stop/unmount when another video claims focus
  useEffect(() => {
    return subscribePlayClaim((activeId) => {
      if (activeId !== id) {
        stopAndUnmount();
      }
    });
  }, [id, stopAndUnmount]);

  // Pause and unmount when scrolled out of viewport
  useEffect(() => {
    const el = hostRef.current;
    if (!el || !isActive || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) {
          stopAndUnmount();
        }
      },
      { threshold: 0.08 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isActive, stopAndUnmount]);

  // Pause and unmount when browser tab becomes hidden
  useEffect(() => {
    if (!isActive) return;
    const onVisibility = () => {
      if (document.hidden) stopAndUnmount();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [isActive, stopAndUnmount]);

  // Start playback right after mounting <video> or switching src while active (with muted fallback)
  useEffect(() => {
    if (!isActive) return;
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    video.muted = false;
    const p = video.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        updateVideoAudio(id, !video.muted);
      }).catch(() => {
        video.muted = true;
        updateVideoAudio(id, false);
        video.play().catch(() => {
          stopAndUnmount();
        });
      });
    }
  }, [id, isActive, src, playRequestToken, stopAndUnmount]);

  const handleToggle = () => {
    if (isActive) {
      stopAndUnmount();
      return;
    }
    claimVideoPlayback(id, true);
    setIsActive(true);
  };

  const containerClasses = framed
    ? 'relative h-full w-full cursor-pointer overflow-hidden bg-[#090B0E]'
    : `relative mx-auto aspect-[9/16] w-full ${maxWidthClass} cursor-pointer overflow-hidden rounded-xl border border-white/[0.08] bg-[#090B0E]`;

  return (
    <div ref={hostRef} onClick={handleToggle} className={containerClasses}>
      {isActive ? (
        <video
          key={src}
          ref={videoRef}
          src={src}
          poster={poster}
          playsInline
          loop
          autoPlay
          aria-label={ariaLabel}
          onEnded={stopAndUnmount}
          className="block h-full w-full object-cover"
        />
      ) : (
        <>
          <img
            src={poster}
            alt={ariaLabel}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="block h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleToggle();
            }}
            aria-label={`Reproducir ${ariaLabel}`}
            className="absolute inset-0 z-10 flex items-center justify-center bg-transparent"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/65 text-[#F3F5F6] transition-colors hover:border-[#CFE65A]/60 hover:text-[#CFE65A]">
              <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
            </span>
          </button>
        </>
      )}
    </div>
  );
}
