'use client';

import { faForwardStep } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useEffect, useRef, useState } from 'react';

interface AssistantIntroOverlayProps {
  avatarSrc: string;
  onComplete: () => void;
  onSkipForDays: (days: number) => void;
}

interface Particle {
  startX: number;
  startY: number;
  sphereX: number;
  sphereY: number;
  sphereZ: number;
  targetX: number;
  targetY: number;
  color: string;
  glowColor: string;
  size: number;
  phase: number;
}

const DURATION_MS = 3000;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

export function AssistantIntroOverlay({
  avatarSrc,
  onComplete,
  onSkipForDays,
}: AssistantIntroOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const [progress, setProgress] = useState(0);
  const [showPortrait, setShowPortrait] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.min(window.innerWidth - 32, window.innerHeight - 190, 440);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const sphereRadius = size * 0.34;
    const portraitRadius = size * 0.4;

    let rafId = 0;
    let startedAt = 0;
    let particles: Particle[] = [];
    let cancelled = false;

    const buildParticles = (img?: HTMLImageElement) => {
      const next: Particle[] = [];
      const sampleGrid = 54;
      const offscreen = document.createElement('canvas');
      offscreen.width = sampleGrid;
      offscreen.height = sampleGrid;
      const octx = offscreen.getContext('2d');
      let pixels: Uint8ClampedArray | null = null;

      if (img && octx) {
        octx.drawImage(img, 0, 0, sampleGrid, sampleGrid);
        try {
          pixels = octx.getImageData(0, 0, sampleGrid, sampleGrid).data;
        } catch {
          pixels = null;
        }
      }

      const rawTargets: { x: number; y: number; color: string; glowColor: string }[] = [];
      const half = sampleGrid / 2;

      for (let gy = 0; gy < sampleGrid; gy += 1) {
        for (let gx = 0; gx < sampleGrid; gx += 1) {
          const nx = (gx + 0.5 - half) / half;
          const ny = (gy + 0.5 - half) / half;
          const dist = Math.hypot(nx, ny);
          if (dist > 0.94) continue;

          if (pixels) {
            const idx = (gy * sampleGrid + gx) * 4;
            const r = pixels[idx];
            const g = pixels[idx + 1];
            const b = pixels[idx + 2];
            rawTargets.push({
              x: cx + nx * portraitRadius,
              y: cy + ny * portraitRadius,
              color: `rgb(${r},${g},${b})`,
              glowColor: dist > 0.72 ? '#e27a31' : `rgb(${Math.min(255, r + 40)},${Math.min(255, g + 30)},${Math.min(255, b + 20)})`,
            });
          } else {
            rawTargets.push({
              x: cx + nx * portraitRadius,
              y: cy + ny * portraitRadius,
              color: '#e27a31',
              glowColor: '#ffb36b',
            });
          }
        }
      }

      const total = rawTargets.length;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));

      for (let i = 0; i < total; i += 1) {
        const t = i / Math.max(1, total - 1);
        const y = 1 - t * 2;
        const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;

        const angle = Math.random() * Math.PI * 2;
        const spread = size * (0.58 + Math.random() * 0.45);
        const target = rawTargets[i];

        next.push({
          startX: cx + Math.cos(angle) * spread,
          startY: cy + Math.sin(angle) * spread,
          sphereX: Math.cos(theta) * radiusAtY * sphereRadius,
          sphereY: y * sphereRadius,
          sphereZ: Math.sin(theta) * radiusAtY * sphereRadius,
          targetX: target.x,
          targetY: target.y,
          color: target.color,
          glowColor: target.glowColor,
          size: 1.4 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
        });
      }

      particles = next;
    };

    const drawFrame = (now: number) => {
      if (cancelled) return;
      if (!startedAt) startedAt = now;
      const elapsed = now - startedAt;
      const pct = Math.min(1, elapsed / DURATION_MS);

      setProgress(Math.round(pct * 100));
      if (elapsed >= 2350) {
        setShowPortrait(true);
      }

      ctx.fillStyle = 'rgba(6, 9, 19, 0.38)';
      ctx.fillRect(0, 0, size, size);

      const spin = elapsed * 0.0034;
      const cosR = Math.cos(spin);
      const sinR = Math.sin(spin);
      const glowPulse = 0.7 + 0.3 * Math.sin(elapsed * 0.009);

      if (elapsed < 2320) {
        const halo = ctx.createRadialGradient(cx, cy, sphereRadius * 0.1, cx, cy, sphereRadius * 1.45);
        halo.addColorStop(0, `rgba(226, 122, 49, ${0.18 * glowPulse})`);
        halo.addColorStop(0.55, `rgba(56, 189, 248, ${0.08 * glowPulse})`);
        halo.addColorStop(1, 'rgba(6, 9, 19, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, size, size);
      }

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const rx = p.sphereX * cosR - p.sphereZ * sinR;
        const rz = p.sphereX * sinR + p.sphereZ * cosR;
        const perspective = 1 + rz / (sphereRadius * 3.1);
        const sx = cx + rx * perspective;
        const sy = cy + p.sphereY * perspective;

        let px = sx;
        let py = sy;
        let dotSize = p.size;
        let color = p.glowColor;
        let alpha = 0.92;

        if (elapsed < 840) {
          const t = easeOutQuart(elapsed / 840);
          px = p.startX + (sx - p.startX) * t;
          py = p.startY + (sy - p.startY) * t;
          alpha = 0.35 + 0.65 * t;
          dotSize = p.size * (0.9 + 0.3 * Math.sin(elapsed * 0.012 + p.phase));
          if (i % 5 === 0) color = '#38bdf8';
          else if (i % 3 === 0) color = '#e27a31';
          else color = '#fef3c7';
        } else if (elapsed < 1470) {
          px = sx;
          py = sy;
          dotSize = p.size * Math.max(0.65, perspective);
          alpha = 0.45 + 0.55 * ((rz + sphereRadius) / (2 * sphereRadius));
          if (i % 6 === 0) color = '#38bdf8';
          else if (i % 2 === 0) color = '#f59e0b';
          else color = '#ffffff';
        } else {
          const t = easeInOutCubic(Math.min(1, (elapsed - 1470) / 960));
          const swirl = Math.sin(t * Math.PI) * 18 * Math.sin(p.phase + elapsed * 0.006);
          px = sx + (p.targetX - sx) * t + swirl * (1 - t);
          py = sy + (p.targetY - sy) * t;
          color = t > 0.35 ? p.color : p.glowColor;
          dotSize = p.size * (1 + t * 0.85);
          alpha = elapsed > 2350 ? Math.max(0, 1 - (elapsed - 2350) / 400) : 0.95;
        }

        if (alpha <= 0.02) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, dotSize, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (elapsed >= DURATION_MS) {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
        return;
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      buildParticles(img);
      rafId = window.requestAnimationFrame(drawFrame);
    };
    img.onerror = () => {
      if (cancelled) return;
      buildParticles();
      rafId = window.requestAnimationFrame(drawFrame);
    };
    img.src = avatarSrc;

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [avatarSrc, onComplete]);

  function finishNow() {
    if (!completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bechedaw Assistant intro animation"
      className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col items-center justify-center overflow-hidden bg-[#060913]/96 px-4 text-white backdrop-blur-sm"
    >
      <div className="absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2 sm:inset-x-auto sm:right-6 sm:top-6 sm:justify-end">
        <div className="order-2 flex w-full items-center justify-center gap-1 rounded-[2px] border border-white/15 bg-white/5 px-2 py-1 text-[10px] uppercase tracking-wider text-white/75 sm:order-1 sm:w-auto">
          <span className="mr-1">Skip for:</span>
          <button
            type="button"
            onClick={() => onSkipForDays(1)}
            className="px-1.5 py-0.5 hover:bg-brand hover:text-white"
          >
            1 Day
          </button>
          <span className="text-white/25">|</span>
          <button
            type="button"
            onClick={() => onSkipForDays(2)}
            className="px-1.5 py-0.5 hover:bg-brand hover:text-white"
          >
            2 Days
          </button>
          <span className="text-white/25">|</span>
          <button
            type="button"
            onClick={() => onSkipForDays(7)}
            className="px-1.5 py-0.5 hover:bg-brand hover:text-white"
          >
            1 Week
          </button>
        </div>

        <button
          type="button"
          onClick={finishNow}
          className="order-1 ml-auto inline-flex items-center gap-1.5 rounded-[2px] bg-brand px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover sm:order-2 sm:ml-0"
        >
          <FontAwesomeIcon icon={faForwardStep} className="h-3 w-3" />
          Skip
        </button>
      </div>

      <div className="relative flex items-center justify-center">
        <canvas ref={canvasRef} className="block rounded-full" />

        <div
          className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-700 ${
            showPortrait ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
          }`}
        >
          <div className="relative rounded-full p-1.5 ring-2 ring-brand shadow-[0_0_55px_rgba(226,122,49,0.55)]">
            <img
              src={avatarSrc}
              alt="Bechedaw Assistant"
              className="h-56 w-56 rounded-full object-cover object-top sm:h-72 sm:w-72"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 text-center">
        <p
          className={`text-xs font-medium uppercase tracking-[0.28em] text-brand transition-opacity duration-500 ${
            showPortrait ? 'opacity-100' : 'opacity-80'
          }`}
        >
          Bechedaw Assistant
        </p>
        <h2
          className={`mt-1.5 text-lg font-medium tracking-wide text-white transition-all duration-500 sm:text-xl ${
            showPortrait ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-75'
          }`}
        >
          Welcome to Bechedaw.com
        </h2>
      </div>

      <div className="absolute bottom-6 left-1/2 w-[min(320px,82vw)] -translate-x-1/2">
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full bg-brand transition-[width] duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
