import React, { useId, useState } from 'react';
import type { SiteTheme } from '../App';

interface AmbientCarBackgroundProps {
  theme: SiteTheme;
}

type AutoPartId = 'brake-rotor' | 'coilover-strut' | 'turbocharger' | 'piston-timing';

const AUTO_PARTS: AutoPartId[] = [
  'brake-rotor',
  'coilover-strut',
  'turbocharger',
  'piston-timing',
];

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r];
}

function pStr(cx: number, cy: number, r: number, deg: number): string {
  const [x, y] = polar(cx, cy, r, deg);
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

function buildGearPath(
  teeth: number,
  rootR: number,
  outerR: number,
  boreR: number
): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step - step * 0.3;
    const a1 = i * step - step * 0.16;
    const a2 = i * step + step * 0.16;
    const a3 = i * step + step * 0.3;
    const p0 = `${(Math.cos(a0) * rootR).toFixed(2)} ${(Math.sin(a0) * rootR).toFixed(2)}`;
    const p1 = `${(Math.cos(a1) * outerR).toFixed(2)} ${(Math.sin(a1) * outerR).toFixed(2)}`;
    const p2 = `${(Math.cos(a2) * outerR).toFixed(2)} ${(Math.sin(a2) * outerR).toFixed(2)}`;
    const p3 = `${(Math.cos(a3) * rootR).toFixed(2)} ${(Math.sin(a3) * rootR).toFixed(2)}`;
    pts.push(`${i === 0 ? 'M' : 'L'} ${p0} L ${p1} L ${p2} L ${p3}`);
  }
  pts.push('Z');
  if (boreR > 0) {
    pts.push(
      `M ${boreR} 0 A ${boreR} ${boreR} 0 1 0 ${-boreR} 0 A ${boreR} ${boreR} 0 1 0 ${boreR} 0 Z`
    );
  }
  return pts.join(' ');
}

function buildCaliperOuterPath(cx: number, cy: number): string {
  // Precision 6-piston monoblock caliper housing with upper/lower radial mount lugs
  return [
    `M ${pStr(cx, cy, 108, -62)}`,
    `L ${pStr(cx, cy, 178, -64)}`,
    `Q ${pStr(cx, cy, 198, -56)} ${pStr(cx, cy, 194, -42)}`,
    `A 194 194 0 0 1 ${pStr(cx, cy, 194, 34)}`,
    `Q ${pStr(cx, cy, 196, 48)} ${pStr(cx, cy, 172, 52)}`,
    `L ${pStr(cx, cy, 110, 48)}`,
    `A 110 110 0 0 0 ${pStr(cx, cy, 108, -62)}`,
    'Z',
  ].join(' ');
}

function buildTurboCompressorVolute(cx: number, cy: number): string {
  // True expanding Archimedean spiral volute flaring tangentially into top-right discharge horn
  const pts: string[] = [];
  const startDeg = -18;
  const endDeg = 278;
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const deg = startDeg + (endDeg - startDeg) * t;
    const r = 84 + 46 * t;
    const [x, y] = polar(cx, cy, r, deg);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  // Tangential compressor discharge neck pointing upward-right
  pts.push(`L ${(cx + 88).toFixed(1)} ${(cy - 158).toFixed(1)}`);
  pts.push(`L ${(cx + 150).toFixed(1)} ${(cy - 158).toFixed(1)}`);
  pts.push(`L ${(cx + 148).toFixed(1)} ${(cy - 84).toFixed(1)}`);
  pts.push(`Q ${(cx + 132).toFixed(1)} ${(cy - 48).toFixed(1)} ${pStr(cx, cy, 86, -18)}`);
  pts.push('Z');
  return pts.join(' ');
}

function buildTubularCoilHalf(
  yStart: number,
  yEnd: number,
  radius: number,
  wireHalf: number,
  leftToRight: boolean
): string {
  const x0 = leftToRight ? -radius : radius;
  const x1 = leftToRight ? radius : -radius;
  const c1x = leftToRight ? -radius * 0.42 : radius * 0.42;
  const c2x = leftToRight ? radius * 0.42 : -radius * 0.42;
  const dy = yEnd - yStart;
  const yMid1 = yStart + dy * 0.34;
  const yMid2 = yStart + dy * 0.66;

  return [
    `M ${x0} ${(yStart - wireHalf).toFixed(1)}`,
    `C ${c1x.toFixed(1)} ${(yMid1 - wireHalf).toFixed(1)}, ${c2x.toFixed(1)} ${(yMid2 - wireHalf).toFixed(1)}, ${x1} ${(yEnd - wireHalf).toFixed(1)}`,
    `A ${wireHalf} ${wireHalf} 0 0 ${leftToRight ? 1 : 0} ${x1} ${(yEnd + wireHalf).toFixed(1)}`,
    `C ${c2x.toFixed(1)} ${(yMid2 + wireHalf).toFixed(1)}, ${c1x.toFixed(1)} ${(yMid1 + wireHalf).toFixed(1)}, ${x0} ${(yStart + wireHalf).toFixed(1)}`,
    `A ${wireHalf} ${wireHalf} 0 0 ${leftToRight ? 1 : 0} ${x0} ${(yStart - wireHalf).toFixed(1)}`,
    'Z',
  ].join(' ');
}

const ROTOR_CX = 452;
const ROTOR_CY = 220;
const CALIPER_OUTER_PATH = buildCaliperOuterPath(ROTOR_CX, ROTOR_CY);

const TURBO_CX = 392;
const TURBO_CY = 232;
const TURBO_VOLUTE_PATH = buildTurboCompressorVolute(TURBO_CX, TURBO_CY);

const CAM_GEAR_PATH = buildGearPath(18, 76, 89, 22);
const CRANK_GEAR_PATH = buildGearPath(12, 36, 46, 13);

const COIL_PITCH = 38;
const COIL_TURNS = [-166, -128, -90, -52, -14];

export const AmbientCarBackground: React.FC<AmbientCarBackgroundProps> = ({ theme }) => {
  const isDark = theme === 'dark';
  const [cycleIndex, setCycleIndex] = useState(0);
  const uid = useId().replace(/:/g, '');

  const activePart = AUTO_PARTS[cycleIndex % AUTO_PARTS.length];
  const mirrorDirection = cycleIndex % 2 === 1;

  const accent = isDark ? '#22D3EE' : '#0284C7';
  const primary = isDark ? '#38BDF8' : '#2563EB';
  const highlight = isDark ? '#BAE6FD' : '#1D4ED8';

  const axisGradId = `partAxisGrad-${uid}`;
  const glowId = `neonPartGlow-${uid}`;
  const caliperMaskId = `caliperMask-${uid}`;
  const shaftMaskId = `shaftMask-${uid}`;
  const frontCoilsMaskId = `frontCoilsMask-${uid}`;
  const turboShroudMaskId = `turboShroudMask-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Restrained ambient cobalt aura */}
      <div
        className="ambient-car-aura absolute inset-x-0 top-[22%] mx-auto h-[380px] w-[88vw] max-w-[1040px] rounded-full blur-3xl transition-colors duration-500"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse at center, rgba(14,165,233,0.12) 0%, rgba(37,99,235,0.06) 46%, transparent 74%)'
            : 'radial-gradient(ellipse at center, rgba(14,165,233,0.09) 0%, rgba(37,99,235,0.04) 48%, transparent 74%)',
        }}
      />

      {/* Slow, detailed CAD-blueprint automotive part cycle */}
      <div
        key={cycleIndex}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            setCycleIndex((c) => c + 1);
          }
        }}
        className="ambient-car-cycle absolute inset-x-0 top-[26%] sm:top-[22%] [@media(max-height:520px)]:top-[10%] flex items-center justify-center"
      >
        <div
          className={`w-[108vw] max-w-[980px] min-w-[360px] sm:w-[82vw] [@media(max-height:520px)]:w-[min(74vw,calc(76vh*2.27))] [@media(max-height:520px)]:min-w-0 ${
            mirrorDirection ? '-scale-x-100' : ''
          }`}
        >
          <svg
            key={activePart}
            viewBox="0 0 1000 440"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`w-full h-auto ${
              isDark
                ? 'opacity-[0.38] sm:opacity-[0.31]'
                : 'opacity-[0.23] sm:opacity-[0.19]'
            }`}
          >
            <defs>
              <linearGradient id={axisGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={accent} stopOpacity="0" />
                <stop offset="20%" stopColor={accent} stopOpacity="0.6" />
                <stop offset="80%" stopColor={primary} stopOpacity="0.6" />
                <stop offset="100%" stopColor={primary} stopOpacity="0" />
              </linearGradient>

              <filter id={glowId} x="-8%" y="-12%" width="116%" height="128%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* True geometric occlusion masks (transparent cutouts, zero opaque blobs) */}
              <mask id={caliperMaskId}>
                <rect x="0" y="0" width="1000" height="440" fill="white" />
                <path d={CALIPER_OUTER_PATH} fill="black" />
              </mask>

              <mask id={shaftMaskId}>
                <rect x="-150" y="-280" width="300" height="560" fill="white" />
                <rect x="-14" y="-190" width="28" height="232" fill="black" />
                <rect x="-30" y="42" width="60" height="160" fill="black" />
              </mask>

              <mask id={frontCoilsMaskId}>
                <rect x="-150" y="-280" width="300" height="560" fill="white" />
                {COIL_TURNS.map((yPos) => (
                  <path
                    key={`fmask-${yPos}`}
                    d={buildTubularCoilHalf(yPos, yPos + COIL_PITCH / 2, 56, 6.8, true)}
                    fill="black"
                  />
                ))}
                {/* Helper spring front coil occlusion */}
                <path
                  d={buildTubularCoilHalf(-198, -182, 56, 5.4, true)}
                  fill="black"
                />
              </mask>

              <mask id={turboShroudMaskId}>
                <rect x="0" y="0" width="1000" height="440" fill="white" />
                <circle cx={TURBO_CX} cy={TURBO_CY} r={78} fill="black" />
              </mask>
            </defs>

            {/* Subtle CAD datum crosshair */}
            <g filter={`url(#${glowId})`}>
              <line
                x1="90"
                y1="220"
                x2="910"
                y2="220"
                stroke={`url(#${axisGradId})`}
                strokeOpacity={isDark ? '0.26' : '0.20'}
                strokeWidth="1.1"
                strokeDasharray="14 10"
                className="road-line-trace"
              />
            </g>

            {/* 1. 6-PISTON MONOBLOCK CALIPER & 2-PIECE FLOATING VENTILATED BRAKE ROTOR */}
            {activePart === 'brake-rotor' && (
              <g filter={`url(#${glowId})`}>
                {/* Rotating 2-piece Ventilated Rotor (cleanly occluded behind caliper) */}
                <g mask={`url(#${caliperMaskId})`}>
                  <g transform={`translate(${ROTOR_CX}, ${ROTOR_CY})`}>
                    <g className="ambient-wheel-spin">
                      {/* Outer disc + ventilated vane edge ring */}
                      <circle
                        cx={0}
                        cy={0}
                        r={154}
                        stroke={accent}
                        strokeWidth="2.8"
                        className="car-contour-trace"
                      />
                      <circle
                        cx={0}
                        cy={0}
                        r={143}
                        stroke={highlight}
                        strokeWidth="1.2"
                        strokeOpacity="0.7"
                      />
                      {/* 24 internal ventilated radial cooling vanes on rim edge */}
                      {Array.from({ length: 24 }, (_, idx) => {
                        const deg = idx * 15;
                        const [vx1, vy1] = polar(0, 0, 144, deg);
                        const [vx2, vy2] = polar(0, 0, 153, deg + 5);
                        return (
                          <line
                            key={`vane-${deg}`}
                            x1={vx1.toFixed(1)}
                            y1={vy1.toFixed(1)}
                            x2={vx2.toFixed(1)}
                            y2={vy2.toFixed(1)}
                            stroke={primary}
                            strokeWidth="1.2"
                            strokeOpacity="0.65"
                          />
                        );
                      })}

                      {/* Friction track inner boundary */}
                      <circle
                        cx={0}
                        cy={0}
                        r={86}
                        stroke={primary}
                        strokeWidth="2"
                        className="car-contour-trace-fast"
                      />

                      {/* 8 Swept gas slots + 32 staggered cross-drilled chamfered cooling holes */}
                      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                        const [sx1, sy1] = polar(0, 0, 90, deg);
                        const [scpx, scpy] = polar(0, 0, 114, deg + 8);
                        const [sx2, sy2] = polar(0, 0, 138, deg + 16);

                        return (
                          <g key={`arr-${deg}`}>
                            <path
                              d={`M ${sx1.toFixed(1)} ${sy1.toFixed(1)} Q ${scpx.toFixed(1)} ${scpy.toFixed(1)} ${sx2.toFixed(1)} ${sy2.toFixed(1)}`}
                              stroke={accent}
                              strokeWidth="2.1"
                              strokeLinecap="round"
                            />
                            {[
                              { r: 96, offset: 22 },
                              { r: 109, offset: 26.5 },
                              { r: 122, offset: 31 },
                              { r: 135, offset: 35.5 },
                            ].map((h, hi) => {
                              const [hx, hy] = polar(0, 0, h.r, deg + h.offset);
                              return (
                                <circle
                                  key={hi}
                                  cx={hx.toFixed(1)}
                                  cy={hy.toFixed(1)}
                                  r={2.9}
                                  stroke={highlight}
                                  strokeWidth="1.3"
                                />
                              );
                            })}
                          </g>
                        );
                      })}

                      {/* 2-Piece Aluminum Rotor Hat + 10 Floating Bobbins */}
                      <circle cx={0} cy={0} r={76} stroke={accent} strokeWidth="2.2" />
                      <circle cx={0} cy={0} r={62} stroke={primary} strokeWidth="1.4" strokeOpacity="0.72" />
                      {Array.from({ length: 10 }, (_, idx) => {
                        const deg = idx * 36;
                        const [bx, by] = polar(0, 0, 69, deg);
                        return (
                          <g key={`bob-${deg}`}>
                            <circle cx={bx.toFixed(1)} cy={by.toFixed(1)} r={4.2} stroke={highlight} strokeWidth="1.4" />
                            <circle cx={bx.toFixed(1)} cy={by.toFixed(1)} r={1.8} stroke={primary} strokeWidth="1" />
                          </g>
                        );
                      })}

                      {/* 5 Lug Stud Holes + Center Hub Bore */}
                      <circle cx={0} cy={0} r={22} stroke={highlight} strokeWidth="2.1" />
                      <circle cx={0} cy={0} r={14} stroke={primary} strokeWidth="1.4" />
                      {[0, 72, 144, 216, 288].map((deg) => {
                        const [lx, ly] = polar(0, 0, 42, deg);
                        return (
                          <g key={`lug-${deg}`}>
                            <circle cx={lx.toFixed(1)} cy={ly.toFixed(1)} r={8.5} stroke={accent} strokeWidth="1.8" />
                            <circle cx={lx.toFixed(1)} cy={ly.toFixed(1)} r={4.2} stroke={highlight} strokeWidth="1.2" />
                          </g>
                        );
                      })}
                    </g>
                  </g>
                </g>

                {/* Foreground 6-Piston Monoblock Brake Caliper */}
                <path
                  d={CALIPER_OUTER_PATH}
                  stroke={accent}
                  strokeWidth="3"
                  strokeLinejoin="round"
                  className="car-contour-trace"
                />
                {/* Machined caliper stiffening ribs & pad inspection window */}
                <path
                  d={`M ${pStr(ROTOR_CX, ROTOR_CY, 118, -56)} A 118 118 0 0 1 ${pStr(ROTOR_CX, ROTOR_CY, 118, 42)} L ${pStr(ROTOR_CX, ROTOR_CY, 134, 42)} A 134 134 0 0 0 ${pStr(ROTOR_CX, ROTOR_CY, 134, -56)} Z`}
                  stroke={primary}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                {/* Pad retention crossover pin + bolt */}
                <line
                  x1={polar(ROTOR_CX, ROTOR_CY, 114, -7)[0].toFixed(1)}
                  y1={polar(ROTOR_CX, ROTOR_CY, 114, -7)[1].toFixed(1)}
                  x2={polar(ROTOR_CX, ROTOR_CY, 178, -7)[0].toFixed(1)}
                  y2={polar(ROTOR_CX, ROTOR_CY, 178, -7)[1].toFixed(1)}
                  stroke={highlight}
                  strokeWidth="1.8"
                />

                {/* 3 Dual-Ring Machined Piston Bores along Caliper Spine */}
                {[
                  { deg: -35, r: 158, rad: 13.5 },
                  { deg: -7, r: 162, rad: 15 },
                  { deg: 21, r: 158, rad: 13.5 },
                ].map((p, idx) => {
                  const [px, py] = polar(ROTOR_CX, ROTOR_CY, p.r, p.deg);
                  return (
                    <g key={`piston-${idx}`}>
                      <circle cx={px.toFixed(1)} cy={py.toFixed(1)} r={p.rad} stroke={accent} strokeWidth="2" />
                      <circle cx={px.toFixed(1)} cy={py.toFixed(1)} r={p.rad * 0.62} stroke={highlight} strokeWidth="1.3" />
                    </g>
                  );
                })}

                {/* Radial Caliper Mounting Ears & Knuckle Bolts */}
                {[-53, 39].map((deg) => {
                  const [mx, my] = polar(ROTOR_CX, ROTOR_CY, 184, deg);
                  return (
                    <g key={`mount-${deg}`}>
                      <circle cx={mx.toFixed(1)} cy={my.toFixed(1)} r={7} stroke={highlight} strokeWidth="1.7" />
                      <circle cx={mx.toFixed(1)} cy={my.toFixed(1)} r={3} stroke={primary} strokeWidth="1.2" />
                    </g>
                  );
                })}

                {/* Top Bleeder Nipple + Braided AN-3 Hydraulic Brake Line */}
                <path
                  d={`M ${pStr(ROTOR_CX, ROTOR_CY, 184, -60)} L ${(ROTOR_CX + 114).toFixed(1)} ${(ROTOR_CY - 178).toFixed(1)} L ${(ROTOR_CX + 126).toFixed(1)} ${(ROTOR_CY - 170).toFixed(1)} L ${pStr(ROTOR_CX, ROTOR_CY, 190, -54)}`}
                  stroke={highlight}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d={`M ${pStr(ROTOR_CX, ROTOR_CY, 193, -24)} Q ${(ROTOR_CX + 230).toFixed(1)} ${(ROTOR_CY - 70).toFixed(1)} ${(ROTOR_CX + 245).toFixed(1)} ${(ROTOR_CY - 138).toFixed(1)}`}
                  stroke={primary}
                  strokeWidth="2.2"
                  strokeDasharray="6 3"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* 2. TRUE 3D HELICAL COILOVER STRUT & EXTERNAL PIGGYBACK RESERVOIR */}
            {activePart === 'coilover-strut' && (
              <g filter={`url(#${glowId})`} transform="translate(500, 222) rotate(68)">
                {/* Centerline CAD datum */}
                <line
                  x1="0"
                  y1="-276"
                  x2="0"
                  y2="278"
                  stroke={primary}
                  strokeOpacity="0.28"
                  strokeWidth="1.1"
                  strokeDasharray="10 8"
                />

                {/* Slotted Billet Top Camber Pillow-Ball Mount */}
                <path
                  d="M -72 -236 L 72 -236 L 78 -216 L -78 -216 Z"
                  stroke={accent}
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                  className="car-contour-trace"
                />
                <rect x="-58" y="-230" width="22" height="7" rx="3.5" stroke={highlight} strokeWidth="1.3" />
                <rect x="36" y="-230" width="22" height="7" rx="3.5" stroke={highlight} strokeWidth="1.3" />
                <circle cx={-48} cy={-226.5} r={3.5} stroke={accent} strokeWidth="1.3" />
                <circle cx={48} cy={-226.5} r={3.5} stroke={accent} strokeWidth="1.3" />
                {/* Spherical pillow-ball bearing + top nylock nut */}
                <path
                  d="M -24 -236 L -18 -254 L 18 -254 L 24 -236"
                  stroke={highlight}
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <circle cx={0} cy={-245} r={6.5} stroke={accent} strokeWidth="1.6" />

                {/* Upper Billet Spring Perch */}
                <path
                  d="M -60 -212 L 60 -212 L 54 -198 L -54 -198 Z"
                  stroke={primary}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />

                {/* Layer 1: Back Helical Coils (occluded cleanly behind chrome damper shaft) */}
                <g mask={`url(#${shaftMaskId})`}>
                  <path
                    d={buildTubularCoilHalf(-182, -166, 56, 5.2, false)}
                    stroke={primary}
                    strokeOpacity="0.46"
                    strokeWidth="1.8"
                  />
                  {COIL_TURNS.slice(0, 4).map((yPos) => (
                    <path
                      key={`bcoil-${yPos}`}
                      d={buildTubularCoilHalf(yPos + COIL_PITCH / 2, yPos + COIL_PITCH, 56, 6.4, false)}
                      stroke={primary}
                      strokeOpacity="0.48"
                      strokeWidth="2.1"
                    />
                  ))}
                </g>

                {/* Layer 2: Hard-Chrome Inner Damper Shaft & Threaded Shock Body (occluded behind front coils) */}
                <g mask={`url(#${frontCoilsMaskId})`}>
                  {/* Chrome Damper Shaft + Bump Stop */}
                  <rect x="-12" y="-198" width="24" height="240" stroke={highlight} strokeWidth="2.1" />
                  <line x1="-5" y1="-198" x2="-5" y2="42" stroke={primary} strokeOpacity="0.5" strokeWidth="1.1" />
                  {/* Progressive polyurethane bump stop */}
                  <path
                    d="M -22 -14 L 22 -14 L 26 24 L -26 24 Z"
                    stroke={primary}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <line x1="-23" y1="0" x2="23" y2="0" stroke={primary} strokeOpacity="0.6" strokeWidth="1.2" />
                  <line x1="-24" y1="12" x2="24" y2="12" stroke={primary} strokeOpacity="0.6" strokeWidth="1.2" />

                  {/* Helper / Tender Spring Divider Collar */}
                  <path
                    d="M -54 -176 L 54 -176 L 54 -166 L -54 -166 Z"
                    stroke={highlight}
                    strokeWidth="1.7"
                  />
                </g>

                {/* Layer 3: Front Helical Double-Wall Tubular Coils */}
                {/* Helper spring front turn */}
                <path
                  d={buildTubularCoilHalf(-198, -182, 56, 5.2, true)}
                  stroke={primary}
                  strokeWidth="2"
                />
                {/* Main progressive helical coils */}
                {COIL_TURNS.map((yPos) => (
                  <path
                    key={`fcoil-${yPos}`}
                    d={buildTubularCoilHalf(yPos, yPos + COIL_PITCH / 2, 56, 6.4, true)}
                    stroke={accent}
                    strokeWidth="2.4"
                    className="car-contour-trace"
                  />
                ))}

                {/* Lower Spring Perch + Twin Scalloped Spanner Lock Collars */}
                <path
                  d="M -58 22 L 58 22 L 50 38 L -50 38 Z"
                  stroke={accent}
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <rect x="-46" y="42" width="92" height="15" rx="3" stroke={highlight} strokeWidth="2" />
                <line x1="-28" y1="42" x2="-28" y2="57" stroke={primary} strokeWidth="1.4" />
                <line x1="0" y1="42" x2="0" y2="57" stroke={primary} strokeWidth="1.4" />
                <line x1="28" y1="42" x2="28" y2="57" stroke={primary} strokeWidth="1.4" />

                <rect x="-42" y="61" width="84" height="13" rx="3" stroke={primary} strokeWidth="1.8" />
                <line x1="-20" y1="61" x2="-20" y2="74" stroke={highlight} strokeWidth="1.3" />
                <line x1="20" y1="61" x2="20" y2="74" stroke={highlight} strokeWidth="1.3" />

                {/* Fine-Threaded Shock Damper Tube */}
                <rect
                  x="-28"
                  y="74"
                  width="56"
                  height="122"
                  rx="2"
                  stroke={accent}
                  strokeWidth="2.6"
                  className="car-contour-trace"
                />
                {Array.from({ length: 13 }, (_, idx) => {
                  const ty = 83 + idx * 8.5;
                  return (
                    <line
                      key={ty}
                      x1="-27"
                      y1={ty}
                      x2="27"
                      y2={ty}
                      stroke={primary}
                      strokeOpacity="0.48"
                      strokeWidth="1.1"
                    />
                  );
                })}

                {/* External Piggyback Nitrogen Reservoir + Braided Bridge + CNC Dials */}
                <path
                  d="M -28 164 L -56 164 L -56 144 L -28 144"
                  stroke={highlight}
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <rect
                  x="-106"
                  y="66"
                  width="42"
                  height="122"
                  rx="10"
                  stroke={accent}
                  strokeWidth="2.4"
                  className="car-contour-trace-fast"
                />
                {/* Reservoir CNC compression dial + cooling ribs */}
                <circle cx={-85} cy={86} r={11} stroke={highlight} strokeWidth="1.7" />
                <circle cx={-85} cy={86} r={4.5} stroke={accent} strokeWidth="1.4" />
                <line x1="-104" y1="112" x2="-66" y2="112" stroke={primary} strokeWidth="1.4" />
                <line x1="-104" y1="126" x2="-66" y2="126" stroke={primary} strokeWidth="1.4" />
                <line x1="-104" y1="140" x2="-66" y2="140" stroke={primary} strokeWidth="1.4" />
                <path d="M -56 154 L -64 154" stroke={highlight} strokeWidth="2.4" />

                {/* Forged Lower Knuckle Clevis + Sway-Bar End-Link Tab */}
                <path
                  d="M -32 196 L 32 196 L 46 254 L 16 260 L 12 224 L -12 224 L -16 260 L -46 254 Z"
                  stroke={accent}
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                  className="car-contour-trace"
                />
                <circle cx={-28} cy={240} r={7.5} stroke={highlight} strokeWidth="1.8" />
                <circle cx={28} cy={240} r={7.5} stroke={highlight} strokeWidth="1.8" />
                {/* Welded sway-bar end-link gusset bracket */}
                <path
                  d="M 28 178 L 56 186 L 56 208 L 32 204"
                  stroke={primary}
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <circle cx={46} cy={196} r={5} stroke={highlight} strokeWidth="1.5" />
              </g>
            )}

            {/* 3. PRECISION BALL-BEARING TURBOCHARGER WITH SPIRAL VOLUTE & 6+6 BILLET IMPELLER */}
            {activePart === 'turbocharger' && (
              <g filter={`url(#${glowId})`}>
                {/* Expanding Spiral Compressor Volute + Beaded Discharge Horn */}
                <path
                  d={TURBO_VOLUTE_PATH}
                  stroke={accent}
                  strokeWidth="2.9"
                  strokeLinejoin="round"
                  className="car-contour-trace"
                />
                {/* Inner volute scroll contour (masked behind inlet shroud) */}
                <g mask={`url(#${turboShroudMaskId})`}>
                  <circle
                    cx={TURBO_CX}
                    cy={TURBO_CY}
                    r={94}
                    stroke={primary}
                    strokeOpacity="0.55"
                    strokeWidth="1.5"
                    strokeDasharray="10 6"
                  />
                  {[0, 45, 90, 135, 180, 225, 270].map((deg) => {
                    const [bx, by] = polar(TURBO_CX, TURBO_CY, 98, deg);
                    return (
                      <circle
                        key={`cbolt-${deg}`}
                        cx={bx.toFixed(1)}
                        cy={by.toFixed(1)}
                        r={3.5}
                        stroke={highlight}
                        strokeWidth="1.3"
                      />
                    );
                  })}
                </g>

                {/* Double Silicone-Hose Coupler Bead Rings on Discharge */}
                <line x1={TURBO_CX + 86} y1={TURBO_CY - 144} x2={TURBO_CX + 152} y2={TURBO_CY - 144} stroke={highlight} strokeWidth="2" />
                <line x1={TURBO_CX + 86} y1={TURBO_CY - 134} x2={TURBO_CX + 152} y2={TURBO_CY - 134} stroke={primary} strokeWidth="1.5" />

                {/* Ported Anti-Surge Compressor Inlet Bellmouth */}
                <circle
                  cx={TURBO_CX}
                  cy={TURBO_CY}
                  r={78}
                  stroke={accent}
                  strokeWidth="2.4"
                  className="car-contour-trace-fast"
                />
                <circle cx={TURBO_CX} cy={TURBO_CY} r={64} stroke={highlight} strokeWidth="1.8" />
                {/* 10 Circumferential Anti-Surge Slots */}
                {Array.from({ length: 10 }, (_, idx) => {
                  const deg = idx * 36;
                  const [x1, y1] = polar(TURBO_CX, TURBO_CY, 71, deg - 10);
                  const [x2, y2] = polar(TURBO_CX, TURBO_CY, 71, deg + 10);
                  return (
                    <path
                      key={`surge-${deg}`}
                      d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} A 71 71 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`}
                      stroke={primary}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Spinning 6+6 CNC Billet Compressor Wheel */}
                <g transform={`translate(${TURBO_CX}, ${TURBO_CY})`}>
                  <g className="ambient-wheel-spin">
                    <circle cx={0} cy={0} r={14} stroke={highlight} strokeWidth="1.9" />
                    <circle cx={0} cy={0} r={6.5} stroke={accent} strokeWidth="1.5" />
                    {[0, 60, 120, 180, 240, 300].map((deg) => {
                      const a = (deg * Math.PI) / 180;
                      const b = ((deg + 30) * Math.PI) / 180;
                      // Main airfoil blade (leading & trailing edge contour)
                      const x1 = Math.cos(a) * 14;
                      const y1 = Math.sin(a) * 14;
                      const c1x = Math.cos(a + 0.34) * 38;
                      const c1y = Math.sin(a + 0.34) * 38;
                      const x2 = Math.cos(a + 0.54) * 61;
                      const y2 = Math.sin(a + 0.54) * 61;
                      const x3 = Math.cos(a + 0.64) * 61;
                      const y3 = Math.sin(a + 0.64) * 61;
                      const c2x = Math.cos(a + 0.45) * 39;
                      const c2y = Math.sin(a + 0.45) * 39;
                      const x4 = Math.cos(a + 0.14) * 15;
                      const y4 = Math.sin(a + 0.14) * 15;

                      // Splitter blade
                      const sx1 = Math.cos(b) * 26;
                      const sy1 = Math.sin(b) * 26;
                      const scpx = Math.cos(b + 0.28) * 44;
                      const scpy = Math.sin(b + 0.28) * 44;
                      const sx2 = Math.cos(b + 0.44) * 61;
                      const sy2 = Math.sin(b + 0.44) * 61;

                      return (
                        <g key={`blade-${deg}`}>
                          <path
                            d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x4.toFixed(1)} ${y4.toFixed(1)} Z`}
                            stroke={accent}
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                          />
                          <path
                            d={`M ${sx1.toFixed(1)} ${sy1.toFixed(1)} Q ${scpx.toFixed(1)} ${scpy.toFixed(1)} ${sx2.toFixed(1)} ${sy2.toFixed(1)}`}
                            stroke={primary}
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    })}
                  </g>
                </g>

                {/* Center Housing Rotating Assembly (CHRA) + Oil/Coolant Fittings */}
                <path
                  d="M 526 184 L 594 184 L 594 282 L 526 282"
                  stroke={primary}
                  strokeWidth="2.4"
                  className="car-contour-trace"
                />
                {/* Machined cooling jacket ribs */}
                <line x1="548" y1="184" x2="548" y2="282" stroke={highlight} strokeWidth="1.3" strokeOpacity="0.6" />
                <line x1="564" y1="184" x2="564" y2="282" stroke={highlight} strokeWidth="1.3" strokeOpacity="0.6" />
                <line x1="580" y1="184" x2="580" y2="282" stroke={highlight} strokeWidth="1.3" strokeOpacity="0.6" />
                {/* Coolant banjo port */}
                <circle cx={564} cy={233} r={11} stroke={accent} strokeWidth="1.8" />
                <circle cx={564} cy={233} r={5} stroke={highlight} strokeWidth="1.3" />
                {/* Top AN-4 Oil Feed Flange + Hex Fitting */}
                <path d="M 548 184 L 548 156 L 578 156 L 578 184" stroke={highlight} strokeWidth="1.8" />
                <rect x="556" y="142" width="14" height="14" stroke={accent} strokeWidth="1.5" />
                {/* Bottom 2-Bolt Oil Drain Flange */}
                <path d="M 542 282 L 534 312 L 592 312 L 584 282" stroke={highlight} strokeWidth="1.8" />
                <circle cx={544} cy={303} r={3.2} stroke={primary} strokeWidth="1.2" />
                <circle cx={582} cy={303} r={3.2} stroke={primary} strokeWidth="1.2" />

                {/* Dual-Port Wastegate Actuator Canister & Turnbuckle Rod */}
                <path
                  d="M 484 140 L 484 166 L 512 184"
                  stroke={primary}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <rect
                  x="456"
                  y="92"
                  width="68"
                  height="48"
                  rx="10"
                  stroke={accent}
                  strokeWidth="2.2"
                  className="car-contour-trace-fast"
                />
                <line x1="456" y1="116" x2="524" y2="116" stroke={highlight} strokeWidth="1.6" />
                <path d="M 472 92 L 472 80 L 484 80 L 484 92" stroke={highlight} strokeWidth="1.4" />
                {/* Actuator Rod + Turnbuckle Nut + Turbine Swing Arm */}
                <line x1="524" y1="116" x2="646" y2="146" stroke={highlight} strokeWidth="2.1" />
                <rect x="568" y="122" width="18" height="8" rx="2" transform="rotate(14 577 126)" stroke={accent} strokeWidth="1.4" />
                <path d="M 646 146 L 634 172" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
                <circle cx={646} cy={146} r={5.5} stroke={highlight} strokeWidth="1.6" />

                {/* Twin-Scroll Turbine Housing, V-Band Downpipe Flange & Divided T4 Base */}
                <path
                  d="M 594 164
                     C 626 130, 686 132, 722 166
                     L 748 176
                     L 748 290
                     L 718 302
                     C 686 334, 628 334, 594 300"
                  stroke={accent}
                  strokeWidth="2.9"
                  strokeLinejoin="round"
                  className="car-contour-trace"
                />
                {/* Cast turbine scroll ribs */}
                <path
                  d="M 608 178 C 638 152, 680 156, 706 184"
                  stroke={primary}
                  strokeOpacity="0.6"
                  strokeWidth="1.6"
                />
                <path
                  d="M 608 286 C 638 312, 680 308, 706 280"
                  stroke={primary}
                  strokeOpacity="0.6"
                  strokeWidth="1.6"
                />
                {/* Angled V-Band Outlet Flange + Internal Wastegate Flapper */}
                <ellipse cx={748} cy={233} rx={14} ry={57} stroke={highlight} strokeWidth="2" />
                <ellipse cx={748} cy={233} rx={9} ry={44} stroke={primary} strokeWidth="1.4" />
                <ellipse cx={746} cy={205} rx={4} ry={13} stroke={accent} strokeWidth="1.4" />
                {/* Divided Twin-Scroll T4 Manifold Flange */}
                <path d="M 612 318 L 612 350 L 704 350 L 704 318" stroke={accent} strokeWidth="2.2" />
                <line x1="658" y1="322" x2="658" y2="350" stroke={highlight} strokeWidth="2" />
                <circle cx={622} cy={340} r={3.5} stroke={highlight} strokeWidth="1.3" />
                <circle cx={694} cy={340} r={3.5} stroke={highlight} strokeWidth="1.3" />
              </g>
            )}

            {/* 4. ENGINE CUTAWAY: FORGED PISTON, H-BEAM CONROD, CRANKSHAFT & DOHC TIMING DRIVE */}
            {activePart === 'piston-timing' && (
              <g filter={`url(#${glowId})`}>
                {/* Left Bank: Forged Piston + H-Beam Rod + Counterweighted Crank Throw */}
                <g transform="translate(322, 224) rotate(-14)">
                  {/* Forged Piston Crown with Valve Reliefs & Skirts */}
                  <path
                    d="M -68 -134
                       L -48 -144
                       L -28 -136
                       L 28 -136
                       L 48 -144
                       L 68 -134
                       L 70 -40
                       L 48 -32
                       L 48 -60
                       L -48 -60
                       L -48 -32
                       L -70 -40
                       Z"
                    stroke={accent}
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                    className="car-contour-trace"
                  />
                  {/* Double-line Compression Rings + Oil Control Ring & Drain Holes */}
                  <rect x="-70" y="-122" width="140" height="5" stroke={highlight} strokeWidth="1.4" />
                  <rect x="-70" y="-109" width="140" height="5" stroke={highlight} strokeWidth="1.4" />
                  <rect x="-70" y="-96" width="140" height="6" stroke={primary} strokeWidth="1.5" />
                  {[-48, -24, 0, 24, 48].map((hx) => (
                    <circle key={`drain-${hx}`} cx={hx} cy={-93} r={1.8} stroke={highlight} strokeWidth="1" />
                  ))}

                  {/* Hollow Wrist Pin + Circlip Retainer Ring */}
                  <circle cx={0} cy={-70} r={23} stroke={accent} strokeWidth="2.1" />
                  <circle cx={0} cy={-70} r={18} stroke={primary} strokeWidth="1.2" strokeDasharray="5 3" />
                  <circle cx={0} cy={-70} r={13} stroke={highlight} strokeWidth="1.7" />

                  {/* Forged H-Beam Connecting Rod */}
                  <path
                    d="M -20 -48
                       L -16 62
                       L -48 82
                       L -48 112
                       L -34 112
                       C -24 138, 24 138, 34 112
                       L 48 112
                       L 48 82
                       L 16 62
                       L 20 -48"
                    stroke={accent}
                    strokeWidth="2.7"
                    strokeLinejoin="round"
                    className="car-contour-trace"
                  />
                  {/* Deep recessed H-beam flange pocket */}
                  <path d="M -8 -34 L -7 58 L 7 58 L 8 -34 Z" stroke={primary} strokeWidth="1.5" />
                  {/* Serrated Cap Parting Line & Recessed ARP 12-Point Bolts */}
                  <line x1="-48" y1="98" x2="-28" y2="98" stroke={highlight} strokeWidth="1.7" />
                  <line x1="28" y1="98" x2="48" y2="98" stroke={highlight} strokeWidth="1.7" />
                  <rect x="-42" y="84" width="10" height="12" stroke={highlight} strokeWidth="1.4" />
                  <rect x="32" y="84" width="10" height="12" stroke={highlight} strokeWidth="1.4" />

                  {/* Big-End Rod Journal + Counterweighted Crankshaft Web */}
                  <circle cx={0} cy={98} r={28} stroke={highlight} strokeWidth="2.2" />
                  <circle cx={0} cy={98} r={20} stroke={primary} strokeWidth="1.5" />
                  <path
                    d="M -38 124 A 68 68 0 0 0 56 138 L 30 98"
                    stroke={primary}
                    strokeOpacity="0.65"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </g>

                {/* Blueprint Horizontal Crankshaft Centerline to Timing Drive */}
                <line
                  x1="346"
                  y1="322"
                  x2="560"
                  y2="322"
                  stroke={primary}
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  strokeDasharray="8 6"
                />

                {/* Right Bank: Complete DOHC Timing Belt Drive System */}
                {/* Continuous Toothed Timing Belt Wrapping Upper Cam -> Idler -> Crank -> Tensioner */}
                <path
                  d="M 668 54
                     A 92 92 0 0 1 760 146
                     L 770 248
                     A 24 24 0 0 1 762 266
                     L 647 353
                     A 50 50 0 0 1 564 333
                     L 533 222
                     A 23 23 0 0 1 535 212
                     L 590 97
                     A 92 92 0 0 1 668 54 Z"
                  stroke={accent}
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                  className="car-contour-trace"
                />
                {/* Moving timing belt tooth track inside belt perimeter */}
                <path
                  d="M 668 61
                     A 85 85 0 0 1 753 146
                     L 763 248
                     A 17 17 0 0 1 757 260
                     L 642 348
                     A 43 43 0 0 1 571 330
                     L 540 222
                     A 16 16 0 0 1 542 215
                     L 596 102
                     A 85 85 0 0 1 668 61 Z"
                  stroke={highlight}
                  strokeOpacity="0.72"
                  strokeWidth="2.2"
                  className="road-dash-scroll"
                />

                {/* Spinning Vernier DOHC Camshaft Sprocket (Upper) */}
                <g transform="translate(668, 146)">
                  <g className="ambient-wheel-spin">
                    <path
                      d={CAM_GEAR_PATH}
                      fill="none"
                      fillRule="evenodd"
                      stroke={accent}
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    <circle cx={0} cy={0} r={66} stroke={primary} strokeWidth="1.7" />
                    <circle cx={0} cy={0} r={34} stroke={highlight} strokeWidth="1.9" />
                    <circle cx={0} cy={0} r={11} stroke={accent} strokeWidth="1.6" />
                    {/* 5 Lightened Spokes + Vernier Adjustment Slot Bolts */}
                    {[0, 72, 144, 216, 288].map((deg) => {
                      const [sx, sy] = polar(0, 0, 50, deg);
                      const [bx, by] = polar(0, 0, 27, deg + 36);
                      return (
                        <g key={`cam-${deg}`}>
                          <circle cx={sx.toFixed(1)} cy={sy.toFixed(1)} r={11} stroke={primary} strokeWidth="1.6" />
                          <circle cx={bx.toFixed(1)} cy={by.toFixed(1)} r={3.5} stroke={highlight} strokeWidth="1.4" />
                        </g>
                      );
                    })}
                  </g>
                </g>

                {/* Spinning Crankshaft Timing Sprocket (Lower) */}
                <g transform="translate(612, 318)">
                  <g className="ambient-wheel-spin">
                    <path
                      d={CRANK_GEAR_PATH}
                      fill="none"
                      fillRule="evenodd"
                      stroke={accent}
                      strokeWidth="2.3"
                      strokeLinejoin="round"
                    />
                    <circle cx={0} cy={0} r={26} stroke={highlight} strokeWidth="1.6" />
                    <rect x="-3" y="-17" width="6" height="6" stroke={highlight} strokeWidth="1.2" />
                  </g>
                </g>

                {/* Hydraulic Tensioner Pulley (Left) & Idler Roller (Right) */}
                <g transform="translate(556, 222)">
                  <g className="ambient-wheel-spin">
                    <circle cx={0} cy={0} r={19} stroke={accent} strokeWidth="2.1" />
                    <circle cx={0} cy={0} r={11} stroke={primary} strokeWidth="1.4" />
                    <circle cx={0} cy={0} r={4.5} stroke={highlight} strokeWidth="1.5" />
                  </g>
                </g>
                <path d="M 556 241 L 556 276 L 574 276 L 574 252" stroke={primary} strokeWidth="1.7" strokeLinejoin="round" />

                <g transform="translate(746, 248)">
                  <g className="ambient-wheel-spin">
                    <circle cx={0} cy={0} r={20} stroke={accent} strokeWidth="2.1" />
                    <circle cx={0} cy={0} r={11} stroke={primary} strokeWidth="1.4" />
                    <circle cx={0} cy={0} r={4.5} stroke={highlight} strokeWidth="1.5" />
                  </g>
                </g>
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
