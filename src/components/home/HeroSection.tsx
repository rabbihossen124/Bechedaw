'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

interface SiteSettings {
  heroImage: string;
  heroImages?: string[];
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
}

const DEFAULT_SETTINGS: SiteSettings = {
  heroImage: '/images/hero-banner.jpg',
  heroImages: ['/images/hero-banner.jpg'],
  heroEyebrow: 'Verified Community Marketplace',
  heroTitle: 'Quality Pre-Owned Finds, Trusted Locally.',
  heroDescription:
    'Buy and sell second-hand electronics, furniture, vehicles, books, and everyday essentials in one moderated marketplace with verified sellers and secure online payments.',
};

export function HeroSection() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadSettings() {
      try {
        const res = await apiRequest<SiteSettings>('/settings');
        if (active && res.data) {
          const images =
            res.data.heroImages && res.data.heroImages.length > 0
              ? res.data.heroImages
              : [res.data.heroImage || DEFAULT_SETTINGS.heroImage];
          setSettings({
            heroImage: images[0],
            heroImages: images,
            heroEyebrow: res.data.heroEyebrow || DEFAULT_SETTINGS.heroEyebrow,
            heroTitle: res.data.heroTitle || DEFAULT_SETTINGS.heroTitle,
            heroDescription: res.data.heroDescription || DEFAULT_SETTINGS.heroDescription,
          });
          setActiveSlide(0);
        }
      } catch {
        // Keep default hero banner if settings endpoint fails
      }
    }
    loadSettings();
    return () => {
      active = false;
    };
  }, []);

  const slides =
    settings.heroImages && settings.heroImages.length > 0
      ? settings.heroImages
      : [settings.heroImage || DEFAULT_SETTINGS.heroImage];

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <section className="relative overflow-hidden border-b border-border bg-surface-sand">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-12 md:gap-6 md:py-16 lg:min-h-[540px] lg:gap-10 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="relative z-10 text-center md:col-span-6 md:text-left lg:col-span-5"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-brand sm:text-xs">
            {settings.heroEyebrow}
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl md:text-[34px] lg:text-[44px]">
            {settings.heroTitle}
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted md:mx-0 sm:text-[15px]">
            {settings.heroDescription}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center md:justify-start">
            <Link
              href="/become-seller"
              className="inline-flex w-full items-center justify-center rounded-[2px] bg-brand px-7 py-3.5 text-xs font-medium uppercase tracking-widest text-white transition-colors hover:bg-brand-hover sm:w-auto"
            >
              Start Selling
            </Link>
            <Link
              href="/listings"
              className="inline-flex w-full items-center justify-center rounded-[2px] border border-ink bg-transparent px-7 py-3.5 text-xs font-medium uppercase tracking-widest text-ink transition-colors hover:bg-ink hover:text-surface sm:w-auto"
            >
              Explore Listings
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease: 'easeOut', delay: 0.1 }}
          className="md:col-span-6 lg:col-span-7"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-sand">
            {slides.map((src, idx) => (
              <img
                key={`${src}-${idx}`}
                src={src}
                alt={settings.heroTitle}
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
        </motion.div>
      </div>
    </section>
  );
}
