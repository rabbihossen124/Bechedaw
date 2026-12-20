'use client';

import { faQuoteLeft, faStar } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import type { IReview } from '@/types';

export function Testimonials() {
  const [testimonials, setTestimonials] = useState<IReview[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadTestimonials() {
      try {
        const res = await apiRequest<IReview[]>('/reviews/testimonials?limit=6');
        if (active && res.data && res.data.length > 0) {
          setTestimonials(res.data);
        }
      } catch {
        if (active) {
          setTestimonials([]);
        }
      }
    }

    loadTestimonials();
    return () => {
      active = false;
    };
  }, []);

  if (testimonials.length === 0) {
    return null;
  }

  const current = testimonials[activeIndex] || testimonials[0];

  return (
    <section className="bg-surface-dark text-white">
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <FontAwesomeIcon icon={faQuoteLeft} className="mx-auto h-7 w-7 text-brand" />

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
          &ldquo;{current.comment}&rdquo;
        </p>

        <div className="mt-5 flex items-center justify-center gap-1 text-brand">
          {Array.from({ length: 5 }).map((_, idx) => (
            <FontAwesomeIcon
              key={idx}
              icon={faStar}
              className={`h-3.5 w-3.5 ${idx < current.rating ? 'text-brand' : 'text-white/25'}`}
            />
          ))}
        </div>

        <p className="mt-4 text-sm font-medium uppercase tracking-widest text-white">
          {current.reviewer?.name || 'Verified Buyer'}
        </p>
        {current.listing?.title && (
          <p className="mt-1 text-xs text-white/60">Purchased: {current.listing.title}</p>
        )}

        {testimonials.length > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            {testimonials.map((item, idx) => (
              <button
                key={item._id}
                type="button"
                aria-label={`Show testimonial ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 transition-all ${
                  idx === activeIndex ? 'w-6 bg-brand' : 'w-2 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
