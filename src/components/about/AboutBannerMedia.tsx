'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

interface BannerSettingsResponse {
  heroImage?: string;
  heroImages?: string[];
  heroTitle?: string;
}

export function AboutBannerMedia() {
  const [slides, setSlides] = useState<string[]>([]);
  const [altText, setAltText] = useState('Bechedaw.com Marketplace Banner');
  const [activeSlide, setActiveSlide] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadBanners() {
      try {
        const res = await apiRequest<BannerSettingsResponse>('/settings');
        if (!active || !res.data) return;
        const images =
          res.data.heroImages && res.data.heroImages.length > 0
            ? res.data.heroImages.filter(Boolean)
            : res.data.heroImage
              ? [res.data.heroImage]
              : [];
        setSlides(images);
        if (res.data.heroTitle) {
          setAltText(res.data.heroTitle);
        }
        setActiveSlide(0);
      } catch {
        // Keep empty if settings cannot be fetched
      } finally {
        if (active) setLoaded(true);
      }
    }
    loadBanners();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden border border-border bg-surface-sand">
      {!loaded && <div className="h-full w-full animate-pulse bg-surface-sand" />}

      {slides.map((src, idx) => (
        <img
          key={`${src}-${idx}`}
          src={src}
          alt={altText}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            idx === activeSlide ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        />
      ))}

      {slides.length > 1 && (
        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Show banner ${idx + 1}`}
              onClick={() => setActiveSlide(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === activeSlide ? 'w-6 bg-brand' : 'w-2 bg-white/75 hover:bg-white'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
