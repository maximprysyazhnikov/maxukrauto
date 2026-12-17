import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { SiteContent } from '../types';
import type { SiteTheme } from '../App';

interface HeroBrandShowcaseProps {
  content: SiteContent;
  theme: SiteTheme;
  onSelectSpecialty: (category: string) => void;
}

const SPECIALTIES = [
  { label: 'Diagnostics', category: 'Diagnostics', range: 'Est. $95–$245' },
  { label: 'Brakes', category: 'Brakes', range: 'Est. $320–$840' },
  { label: 'Starters', category: 'Starting & Charging', range: 'Est. $85–$680' },
  { label: 'Suspension', category: 'Suspension', range: 'Est. $265–$1,050' },
  { label: 'A/C & Electric', category: 'A/C & Electrical', range: 'Est. $145–$790' },
];

function drawPrecisionGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pitchR: number,
  toothModule: number,
  innerR: number,
  teeth: number,
  angle: number,
  strokeColor: string,
  fillGrad: CanvasGradient,
  glowColor: string,
  ringColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Outer shadow / glow
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 14;

  // Shared involute-proportioned tooth geometry using universal pitch module
  const step = (Math.PI * 2) / teeth;
  const outerR = pitchR + toothModule * 0.92;
  const rootR = pitchR - toothModule * 1.12;

  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.19;
    const a2 = a0 + step * 0.35;
    const a3 = a0 + step * 0.65;
    const a4 = a0 + step * 0.81;

    if (i === 0) {
      ctx.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    } else {
      ctx.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    }
    ctx.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    ctx.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  ctx.closePath();

  ctx.fillStyle = fillGrad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  // Inner machined ring
  ctx.beginPath();
  ctx.arc(0, 0, rootR * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 5 transparent spoke cutouts punched cleanly through the gear body
  for (let s = 0; s < 5; s++) {
    const sa = (s * Math.PI * 2) / 5;
    const kx = Math.cos(sa) * (rootR * 0.48);
    const ky = Math.sin(sa) * (rootR * 0.48);
    const kr = rootR * 0.13;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(kx, ky, kr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 1)';
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(kx, ky, kr, 0, Math.PI * 2);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Transparent center bore punched cleanly through
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 1)';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.restore();
}

export const HeroBrandShowcase: React.FC<HeroBrandShowcaseProps> = ({
  content,
  theme,
  onSelectSpecialty,
}) => {
  const isDark = theme === 'dark';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.42, hovered: false });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 50, py: 42 });
  const [hoveredSpec, setHoveredSpec] = useState<(typeof SPECIALTIES)[number] | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let time = 0;
    let rpmBoost = 1;
    let lastNow = performance.now();

    const resize = () => {
      const rect = container.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(240, rect.width);
      height = Math.max(145, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const renderFrame = (now = performance.now()) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const targetBoost = pointerRef.current.hovered ? 2.1 : 1.0;
      rpmBoost += (targetBoost - rpmBoost) * Math.min(1, dt * 6);
      if (!prefersReduced) {
        time += dt * rpmBoost;
      }

      // Pure transparent canvas — gears only
      ctx.clearRect(0, 0, width, height);

      // Synchronized interlocking 3-gear train (shared tooth module + exact phase alignment)
      const gearShiftX = (pointerRef.current.x - 0.5) * 14;
      const gearShiftY = (pointerRef.current.y - 0.5) * 10;

      const n1 = 16;
      const n2 = 10;
      const n3 = 9;

      const g1x = width * 0.5 + gearShiftX;
      const g1y = height * 0.46 + gearShiftY;
      const g1PitchR = Math.min(width, height) * (width < 520 ? 0.25 : 0.225);
      const toothModule = (g1PitchR * 2) / n1;
      const theta1 = time * 0.48;

      const steelGrad1 = ctx.createLinearGradient(
        g1x - g1PitchR,
        g1y - g1PitchR,
        g1x + g1PitchR,
        g1y + g1PitchR
      );
      if (isDark) {
        steelGrad1.addColorStop(0, 'rgba(226, 232, 240, 0.22)');
        steelGrad1.addColorStop(0.5, 'rgba(30, 41, 59, 0.48)');
        steelGrad1.addColorStop(1, 'rgba(148, 163, 184, 0.24)');
      } else {
        steelGrad1.addColorStop(0, 'rgba(148, 163, 184, 0.34)');
        steelGrad1.addColorStop(0.5, 'rgba(203, 213, 225, 0.26)');
        steelGrad1.addColorStop(1, 'rgba(100, 116, 139, 0.38)');
      }

      const ringColor = isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(71, 85, 105, 0.32)';

      drawPrecisionGear(
        ctx,
        g1x,
        g1y,
        g1PitchR,
        toothModule,
        g1PitchR * 0.21,
        n1,
        theta1,
        isDark ? 'rgba(148, 163, 184, 0.58)' : 'rgba(71, 85, 105, 0.48)',
        steelGrad1,
        isDark ? 'rgba(37, 99, 235, 0.38)' : 'rgba(37, 99, 235, 0.16)',
        ringColor
      );

      // Left secondary cobalt gear (exact pitch contact + counter-rotating mesh phase)
      const g2PitchR = g1PitchR * (n2 / n1);
      const alpha2 = Math.PI + 0.41;
      const dist2 = g1PitchR + g2PitchR;
      const g2x = g1x + Math.cos(alpha2) * dist2;
      const g2y = g1y + Math.sin(alpha2) * dist2;
      const theta2 = ((n1 + n2) * alpha2 + (n2 - 1) * Math.PI - n1 * theta1) / n2;

      const cobaltGrad = ctx.createLinearGradient(
        g2x - g2PitchR,
        g2y - g2PitchR,
        g2x + g2PitchR,
        g2y + g2PitchR
      );
      if (isDark) {
        cobaltGrad.addColorStop(0, 'rgba(59, 130, 246, 0.32)');
        cobaltGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.45)');
        cobaltGrad.addColorStop(1, 'rgba(37, 99, 235, 0.28)');
      } else {
        cobaltGrad.addColorStop(0, 'rgba(59, 130, 246, 0.24)');
        cobaltGrad.addColorStop(0.5, 'rgba(191, 219, 254, 0.34)');
        cobaltGrad.addColorStop(1, 'rgba(37, 99, 235, 0.22)');
      }

      drawPrecisionGear(
        ctx,
        g2x,
        g2y,
        g2PitchR,
        toothModule,
        g2PitchR * 0.23,
        n2,
        theta2,
        isDark ? 'rgba(96, 165, 250, 0.65)' : 'rgba(37, 99, 235, 0.52)',
        cobaltGrad,
        isDark ? 'rgba(59, 130, 246, 0.45)' : 'rgba(37, 99, 235, 0.18)',
        isDark ? 'rgba(96, 165, 250, 0.3)' : 'rgba(37, 99, 235, 0.28)'
      );

      // Right secondary steel gear (exact pitch contact + counter-rotating mesh phase)
      const g3PitchR = g1PitchR * (n3 / n1);
      const alpha3 = 0.38;
      const dist3 = g1PitchR + g3PitchR;
      const g3x = g1x + Math.cos(alpha3) * dist3;
      const g3y = g1y + Math.sin(alpha3) * dist3;
      const theta3 = ((n1 + n3) * alpha3 + (n3 - 1) * Math.PI - n1 * theta1) / n3;

      drawPrecisionGear(
        ctx,
        g3x,
        g3y,
        g3PitchR,
        toothModule,
        g3PitchR * 0.23,
        n3,
        theta3,
        isDark ? 'rgba(203, 213, 225, 0.48)' : 'rgba(71, 85, 105, 0.42)',
        steelGrad1,
        isDark ? 'rgba(59, 130, 246, 0.35)' : 'rgba(59, 130, 246, 0.14)',
        ringColor
      );

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isDark]);

  const updatePointer = (clientX: number, clientY: number, rect: DOMRect) => {
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    pointerRef.current = { x: nx, y: ny, hovered: true };
    setTilt({
      rx: (ny - 0.5) * -7,
      ry: (nx - 0.5) * 8,
      px: nx * 100,
      py: ny * 100,
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    updatePointer(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    updatePointer(touch.clientX, touch.clientY, e.currentTarget.getBoundingClientRect());
  };

  const handleMouseLeave = () => {
    pointerRef.current = { x: 0.5, y: 0.42, hovered: false };
    setTilt({ rx: 0, ry: 0, px: 50, py: 42 });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchMove}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleMouseLeave}
      className="relative flex h-full min-h-[205px] sm:min-h-[320px] lg:min-h-[360px] [@media(max-height:520px)]:min-h-[205px] flex-col justify-between overflow-hidden bg-transparent text-zinc-900 dark:bg-transparent dark:text-white p-2 sm:p-6 [@media(max-height:520px)]:p-2 select-none transition-colors"
    >
      {/* Transparent canvas rendering only synchronized rotating gears */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 pb-2 sm:pb-3.5 [@media(max-height:520px)]:pb-1 text-[11px] sm:text-xs text-zinc-700 dark:text-slate-300">
        <span className="truncate font-medium tracking-wide text-zinc-900 dark:text-slate-100">
          {content.footerCity} · Mobile Bay
        </span>
        <span className="shrink-0 font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
          {hoveredSpec ? hoveredSpec.range : content.footerPhone}
        </span>
      </div>

      {/* 3D Parallax Metallic Wordmark Centerpiece */}
      <div
        className="relative z-10 my-auto flex flex-col items-center justify-center py-2.5 sm:py-8 [@media(max-height:520px)]:py-1.5 text-center transition-transform duration-150 ease-out"
        style={{
          transform: `perspective(950px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(16px)`,
        }}
      >
        <div
          className={`font-display text-[30px] min-[400px]:text-4xl sm:text-5xl [@media(max-height:520px)]:text-[26px] font-extrabold tracking-tight leading-none ${
            isDark
              ? 'drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]'
              : 'drop-shadow-[0_4px_14px_rgba(255,255,255,0.85)]'
          }`}
        >
          <span className={isDark ? 'chrome-text-sweep' : 'gunmetal-text-sweep'}>MAX</span>
          <span className={isDark ? 'cobalt-text-sweep' : 'cobalt-text-sweep-light'}>UKR</span>
          <span className={isDark ? 'chrome-text-sweep' : 'gunmetal-text-sweep'}>AUTO</span>
        </div>

        <div className="mt-2 sm:mt-3.5 [@media(max-height:520px)]:mt-1.5 flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs font-bold tracking-[0.22em] sm:tracking-[0.26em] text-blue-700 dark:text-blue-400">
          <span
            className="h-px w-5 sm:w-8 bg-gradient-to-r from-transparent to-blue-700 dark:to-blue-400"
            aria-hidden="true"
          />
          <span>MOBILE MECHANIC</span>
          <span
            className="h-px w-5 sm:w-8 bg-gradient-to-l from-transparent to-blue-700 dark:to-blue-400"
            aria-hidden="true"
          />
        </div>

        <div className="mt-1 sm:mt-1.5 text-[10px] sm:text-xs font-medium tracking-[0.16em] sm:tracking-[0.18em] text-zinc-700 dark:text-slate-300">
          WE COME TO YOU
        </div>
      </div>

      {/* Interactive Specialty Quick-Jump Bar */}
      <div className="relative z-10 pt-2.5 sm:pt-4 [@media(max-height:520px)]:pt-1.5 [@media(max-height:520px)]:pr-12">
        <div className="mb-1.5 sm:mb-2.5 hidden sm:flex [@media(max-height:520px)]:hidden items-center justify-between gap-2 text-[11px] text-zinc-600 dark:text-slate-400">
          <span className="truncate">Full Service At Your Location</span>
          <span className="shrink-0 text-zinc-800 dark:text-slate-300">
            {hoveredSpec ? hoveredSpec.label : 'Select specialty'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 [@media(max-height:520px)]:gap-1">
          {SPECIALTIES.map((sp) => (
            <button
              key={sp.category}
              type="button"
              onMouseEnter={() => setHoveredSpec(sp)}
              onMouseLeave={() => setHoveredSpec(null)}
              onClick={() => onSelectSpecialty(sp.category)}
              className="inline-flex min-h-[32px] sm:min-h-[36px] [@media(max-height:520px)]:min-h-[28px] items-center gap-1 rounded-md border border-zinc-300 bg-white/85 px-2 sm:px-2.5 [@media(max-height:520px)]:px-2 py-1 sm:py-1.5 [@media(max-height:520px)]:py-0.5 text-[11px] sm:text-xs [@media(max-height:520px)]:text-[11px] font-medium text-zinc-900 backdrop-blur-sm transition-colors hover:border-blue-600 hover:bg-blue-700 hover:text-white dark:border-white/15 dark:bg-slate-950/75 dark:text-slate-100 dark:hover:border-blue-400/80 dark:hover:bg-blue-600/35 dark:hover:text-white cursor-pointer whitespace-nowrap"
            >
              <span>{sp.label}</span>
              <ArrowUpRight className="h-3 w-3 text-blue-600 dark:text-blue-400 group-hover:text-current" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
