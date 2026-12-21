import type { ReactNode } from 'react';

interface PhoneMockupProps {
  children: ReactNode;
  /** Width sizing utility classes (defaults to balanced showroom proportions). */
  sizeClass?: string;
  /** Optional extra classes on the outer chassis wrapper (avoid transform/filter over active video). */
  className?: string;
}

/**
 * Minimalist realistic phone hardware frame:
 * - Dark graphite chassis (#161A20) with 1px metallic rim, slim 7px bezel,
 *   subtle edge hardware buttons, and centered minimalist Dynamic Island.
 * - Strictly avoids backdrop-filter, filter, or persistent transform so active
 *   <video> surfaces render reliably across Android (Mali/Exynos) and iOS.
 */
export function PhoneMockup({
  children,
  sizeClass = 'w-[min(275px,76vw)] sm:w-[290px] lg:w-[305px]',
  className = '',
}: PhoneMockupProps) {
  return (
    <div className={`relative shrink-0 select-none ${sizeClass} ${className}`}>
      {/* Subtle hardware edge buttons (left: action + volume, right: power) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[68px] -left-[2.5px] h-5 w-[2.5px] rounded-l-sm bg-white/[0.18]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[104px] -left-[2.5px] h-9 w-[2.5px] rounded-l-sm bg-white/[0.18]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[150px] -left-[2.5px] h-9 w-[2.5px] rounded-l-sm bg-white/[0.18]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[118px] -right-[2.5px] h-12 w-[2.5px] rounded-r-sm bg-white/[0.18]"
      />

      {/* Outer graphite chassis */}
      <div className="rounded-[38px] border border-white/[0.14] bg-[#161A20] p-[7px] shadow-[0_24px_48px_rgba(0,0,0,0.48)]">
        {/* Inner 9:16 display viewport */}
        <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[31px] bg-[#090B0E]">
          {/* Minimalist top-centered Dynamic Island (flex centered, zero transform) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-2.5 z-20 flex justify-center"
          >
            <span className="h-[18px] w-[72px] rounded-full bg-black ring-1 ring-white/[0.06]" />
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
