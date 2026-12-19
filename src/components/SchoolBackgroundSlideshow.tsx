import { useEffect, useState } from 'react';
import { ASIAN_SCHOOL_BG_SLIDES } from '../constants/editorialData';

interface SchoolBackgroundSlideshowProps {
  intervalMs?: number;
  imageOpacityClass?: string;
  scrimClassName?: string;
}

export function SchoolBackgroundSlideshow({
  intervalMs = 5000,
  imageOpacityClass = 'opacity-50',
  scrimClassName = 'bg-gradient-to-b from-[var(--gala-bg)]/80 via-[var(--gala-bg)]/68 to-[var(--gala-bg)]/92',
}: SchoolBackgroundSlideshowProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (ASIAN_SCHOOL_BG_SLIDES.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ASIAN_SCHOOL_BG_SLIDES.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden bg-[var(--gala-bg)]">
      {ASIAN_SCHOOL_BG_SLIDES.map((slide, idx) => {
        const isActive = idx === activeIndex;
        return (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[1400ms] ease-in-out ${
              isActive
                ? `${imageOpacityClass} scale-[1.03]`
                : 'opacity-0 scale-100'
            }`}
          />
        );
      })}
      <div className={`absolute inset-0 ${scrimClassName}`} />
    </div>
  );
}
