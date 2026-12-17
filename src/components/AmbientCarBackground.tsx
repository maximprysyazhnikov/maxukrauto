import React, { useState } from 'react';
import type { SiteTheme } from '../App';

interface AmbientCarBackgroundProps {
  theme: SiteTheme;
}

interface WheelConfig {
  cx: number;
  cy: number;
  tireR: number;
  rimR: number;
  squashX?: number;
  tiltDeg?: number;
}

interface VehicleSilhouette {
  id: 'three-quarter-low' | 'three-quarter-high' | 'sport-coupe';
  groundY: number;
  roadAngle?: number;
  roadPivotX?: number;
  reflectionOffset?: number;
  showReflection: boolean;
  bodyPath: string;
  highlightPath: string;
  glassPath: string;
  secondaryGlassPath?: string;
  mirrorPath?: string;
  pillarPaths: string[];
  shoulderPath: string;
  rockerPath: string;
  headlightPaths: string[];
  taillightPath?: string;
  wheels: WheelConfig[];
}

const VEHICLE_SILHOUETTES: VehicleSilhouette[] = [
  // 1. Low-Angle Front 3/4 Dynamic View (from reference)
  {
    id: 'three-quarter-low',
    groundY: 312,
    roadAngle: -6.5,
    roadPivotX: 602,
    showReflection: false,
    bodyPath: `M 142 176
       C 172 156, 232 146, 304 142
       C 352 110, 404 94, 486 92
       C 582 90, 668 98, 728 110
       C 786 126, 838 156, 868 188
       C 876 206, 876 230, 870 250
       L 864 256
       C 862 214, 850 198, 834 198
       C 816 198, 804 216, 802 262
       L 648 278
       C 644 220, 622 204, 594 206
       C 566 208, 548 228, 546 292
       L 462 302
       C 352 308, 214 304, 146 276
       C 128 258, 126 226, 134 198 Z`,
    highlightPath: `M 304 142
       C 354 111, 406 95, 486 93
       C 582 91, 668 99, 728 110
       C 786 126, 838 156, 868 188`,
    glassPath: `M 302 144
       C 348 114, 398 101, 476 100
       L 622 100
       C 634 116, 624 142, 608 162
       C 502 154, 386 150, 302 144 Z`,
    secondaryGlassPath: `M 642 150
       C 656 116, 686 106, 732 112
       C 780 122, 822 148, 842 174
       C 768 172, 688 162, 642 150 Z`,
    pillarPaths: ['M 632 104 L 622 156'],
    shoulderPath: `M 164 176
       C 278 168, 434 170, 566 176
       M 644 176
       C 716 176, 782 178, 832 186`,
    rockerPath: `M 176 194
       C 236 188, 314 192, 358 202
       C 346 228, 308 244, 242 244
       C 188 242, 168 220, 176 194 Z
       M 656 266
       L 794 252`,
    headlightPaths: [
      'M 382 194 C 424 186, 488 184, 536 186 C 524 206, 486 216, 422 214 C 394 212, 382 204, 382 194 Z',
      'M 140 184 C 152 178, 162 186, 156 206 C 144 210, 134 200, 140 184 Z',
    ],
    wheels: [
      { cx: 596, cy: 266, tireR: 54, rimR: 39, squashX: 0.68, tiltDeg: -4 },
      { cx: 834, cy: 244, tireR: 44, rimR: 31, squashX: 0.62, tiltDeg: -3 },
    ],
  },

  // 3. Long-Hood Sport Coupe (side profile from reference)
  {
    id: 'sport-coupe',
    groundY: 289,
    reflectionOffset: 457,
    showReflection: true,
    bodyPath: `M 122 162
       C 146 156, 178 148, 214 138
       C 276 112, 344 96, 412 98
       C 464 100, 508 118, 554 142
       C 638 128, 746 128, 834 152
       C 864 160, 882 178, 884 202
       C 886 222, 876 238, 846 244
       L 802 246
       C 800 205, 778 186, 746 186
       C 714 186, 692 205, 690 246
       L 302 246
       C 300 205, 278 186, 246 186
       C 214 186, 192 205, 190 246
       L 142 242
       C 122 232, 112 208, 118 178 Z`,
    highlightPath: `M 214 138
       C 278 112, 346 97, 414 99
       C 466 101, 510 119, 554 142
       C 644 130, 748 131, 834 152`,
    glassPath: `M 252 138
       C 306 116, 366 108, 422 110
       C 468 112, 506 126, 538 142
       C 452 145, 344 144, 252 138 Z`,
    mirrorPath: 'M 498 144 C 512 136, 528 138, 534 146 C 522 150, 506 149, 498 144 Z',
    pillarPaths: ['M 392 110 L 386 142'],
    shoulderPath: `M 140 168
       C 286 156, 468 156, 636 182
       C 716 172, 788 164, 846 168`,
    rockerPath: `M 342 234
       C 430 210, 548 212, 634 234
       L 342 234 Z`,
    headlightPaths: ['M 800 166 C 826 166, 854 170, 872 178 C 858 184, 826 182, 800 174 Z'],
    taillightPath: 'M 118 162 L 154 166 L 146 180 L 116 178 Z',
    wheels: [
      { cx: 246, cy: 243, tireR: 46, rimR: 35 },
      { cx: 746, cy: 243, tireR: 46, rimR: 35 },
    ],
  },

  // 4. High-Angle Front-Right 3/4 Coupe (from reference)
  {
    id: 'three-quarter-high',
    groundY: 356,
    roadAngle: 17.2,
    roadPivotX: 478,
    showReflection: false,
    bodyPath: `M 142 208
       C 148 166, 174 134, 218 112
       C 298 78, 418 78, 526 112
       C 604 140, 676 182, 746 210
       C 806 218, 852 232, 868 256
       C 876 286, 846 328, 780 344
       C 696 364, 594 366, 514 352
       L 452 332
       C 362 304, 266 266, 198 242
       L 152 228 Z`,
    highlightPath: `M 256 98
       C 344 78, 444 82, 526 112
       C 604 140, 676 182, 746 210
       C 802 218, 846 232, 866 254`,
    glassPath: `M 326 106
       C 414 96, 505 108, 578 142
       C 618 164, 650 184, 668 202
       C 570 202, 488 212, 434 226
       C 402 184, 366 138, 326 106 Z`,
    secondaryGlassPath: `M 186 146
       C 216 112, 266 104, 314 114
       C 350 144, 380 184, 396 226
       C 308 198, 224 172, 186 146 Z`,
    mirrorPath: 'M 334 218 C 352 204, 378 206, 388 224 C 370 232, 344 230, 334 218 Z',
    pillarPaths: ['M 314 114 L 402 224'],
    shoulderPath: `M 426 246
       C 496 224, 594 218, 718 224
       M 218 240
       C 288 260, 354 282, 412 308`,
    rockerPath: `M 728 294
       C 776 286, 828 268, 864 250
       C 860 282, 818 318, 756 322
       C 736 320, 724 308, 728 294 Z`,
    headlightPaths: [
      'M 518 258 C 584 272, 652 282, 718 282 L 714 304 C 656 304, 594 296, 536 276',
    ],
    wheels: [
      { cx: 478, cy: 302, tireR: 54, rimR: 39, squashX: 0.72, tiltDeg: -8 },
      { cx: 168, cy: 222, tireR: 38, rimR: 26, squashX: 0.56, tiltDeg: -6 },
    ],
  },
];

export const AmbientCarBackground: React.FC<AmbientCarBackgroundProps> = ({ theme }) => {
  const isDark = theme === 'dark';
  const [cycleIndex, setCycleIndex] = useState(0);

  const vehicle = VEHICLE_SILHOUETTES[cycleIndex % VEHICLE_SILHOUETTES.length];
  const mirrorDirection = cycleIndex % 2 === 1;

  // Cohesive, laconic dual-theme palette anchored to MAXUKRAUTO Cobalt/Cyan
  const accent = isDark ? '#22D3EE' : '#0284C7';
  const primary = isDark ? '#38BDF8' : '#2563EB';
  const highlight = isDark ? '#BAE6FD' : '#1D4ED8';
  const taillightColor = isDark ? '#EF4444' : '#DC2626';
  const headlightColor = isDark ? '#E0F2FE' : '#0EA5E9';

  const roadTransform = vehicle.roadAngle
    ? `rotate(${vehicle.roadAngle} ${vehicle.roadPivotX ?? 500} ${vehicle.groundY})`
    : undefined;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Restrained ambient cobalt aura */}
      <div
        className="ambient-car-aura absolute inset-x-0 top-[24%] mx-auto h-[380px] w-[88vw] max-w-[1040px] rounded-full blur-3xl transition-colors duration-500"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse at center, rgba(14,165,233,0.12) 0%, rgba(37,99,235,0.06) 46%, transparent 74%)'
            : 'radial-gradient(ellipse at center, rgba(14,165,233,0.09) 0%, rgba(37,99,235,0.04) 48%, transparent 74%)',
        }}
      />

      {/* Slow, laconic architectural silhouette cycle (fresh fade-in -> calm hold -> fade-out per car) */}
      <div
        key={cycleIndex}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            setCycleIndex((c) => c + 1);
          }
        }}
        className={`ambient-car-cycle absolute inset-x-0 flex items-center justify-center ${
          mirrorDirection
            ? 'top-[33%] sm:top-[28%] [@media(max-height:520px)]:top-[14%]'
            : 'top-[45%] sm:top-[40%] [@media(max-height:520px)]:top-[20%]'
        }`}
      >
        <div
          className={`w-[122vw] max-w-[1060px] min-w-[440px] sm:w-[88vw] [@media(max-height:520px)]:w-[min(78vw,calc(72vh*2.27))] [@media(max-height:520px)]:min-w-0 ${
            mirrorDirection ? '-scale-x-100' : ''
          }`}
        >
          <svg
            key={vehicle.id}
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
              {/* Soft road edge fade */}
              <linearGradient id="roadFadeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={accent} stopOpacity="0" />
                <stop offset="18%" stopColor={accent} stopOpacity="0.8" />
                <stop offset="82%" stopColor={primary} stopOpacity="0.9" />
                <stop offset="100%" stopColor={primary} stopOpacity="0" />
              </linearGradient>

              {/* Soft floor reflection vertical fade */}
              <linearGradient id="reflectionMaskGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="white" stopOpacity="0.28" />
                <stop offset="55%" stopColor="white" stopOpacity="0.07" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </linearGradient>

              <mask id="carReflectionMask">
                <rect
                  x="0"
                  y={vehicle.groundY - 2}
                  width="1000"
                  height="150"
                  fill="url(#reflectionMaskGrad)"
                />
              </mask>

              {/* Subtle crisp glow */}
              <filter id="neonCarGlow" x="-8%" y="-12%" width="116%" height="128%">
                <feGaussianBlur stdDeviation="2.6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Laconic animated road horizon + dashed lane underneath */}
            <g filter="url(#neonCarGlow)" transform={roadTransform}>
              <line
                x1="40"
                y1={vehicle.groundY}
                x2="960"
                y2={vehicle.groundY}
                stroke="url(#roadFadeGrad)"
                strokeOpacity={isDark ? '0.52' : '0.40'}
                strokeWidth="1.6"
                strokeLinecap="round"
                className="road-line-trace"
              />

              <line
                x1="30"
                y1={vehicle.groundY + 12}
                x2="970"
                y2={vehicle.groundY + 12}
                stroke="url(#roadFadeGrad)"
                strokeOpacity={isDark ? '0.36' : '0.28'}
                strokeWidth="1.8"
                strokeLinecap="round"
                className="road-dash-scroll"
              />
            </g>

            {/* Laconic vehicle linework + calmly spinning wheels */}
            <g filter="url(#neonCarGlow)">
              <path
                d={vehicle.bodyPath}
                stroke={accent}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="car-contour-trace"
              />

              <path
                d={vehicle.highlightPath}
                stroke={highlight}
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="car-contour-trace-fast"
              />

              <path
                d={vehicle.glassPath}
                stroke={primary}
                strokeWidth="1.8"
                strokeLinejoin="round"
                className="car-contour-trace"
              />

              {vehicle.secondaryGlassPath && (
                <path
                  d={vehicle.secondaryGlassPath}
                  stroke={primary}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  className="car-contour-trace"
                />
              )}

              {vehicle.mirrorPath && (
                <path
                  d={vehicle.mirrorPath}
                  stroke={primary}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              )}

              {vehicle.pillarPaths.map((p, idx) => (
                <path
                  key={idx}
                  d={p}
                  stroke={primary}
                  strokeOpacity="0.52"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
              ))}

              <path
                d={vehicle.shoulderPath}
                stroke={primary}
                strokeWidth="1.7"
                strokeLinecap="round"
                className="car-contour-trace-fast"
              />

              <path
                d={vehicle.rockerPath}
                stroke={primary}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Clean proportional wheels with slow forward rotation */}
              {vehicle.wheels.map((w, wIdx) => {
                const spokeAngles = [0, 72, 144, 216, 288];
                const squash = w.squashX ?? 1;
                const tilt = w.tiltDeg ?? 0;
                const outerTransform = `translate(${w.cx}, ${w.cy})${tilt ? ` rotate(${tilt})` : ''}${squash !== 1 ? ` scale(${squash}, 1)` : ''}`;

                return (
                  <g key={wIdx} transform={outerTransform}>
                    <circle
                      cx={0}
                      cy={0}
                      r={w.tireR}
                      stroke={accent}
                      strokeWidth="2.4"
                      strokeOpacity="0.92"
                      className="car-contour-trace-fast"
                    />

                    <g className="ambient-wheel-spin">
                      <circle
                        cx={0}
                        cy={0}
                        r={w.rimR}
                        stroke={highlight}
                        strokeWidth="1.7"
                        strokeOpacity="0.88"
                      />

                      <circle
                        cx={0}
                        cy={0}
                        r={Math.round(w.rimR * 0.24)}
                        stroke={highlight}
                        strokeWidth="1.5"
                        strokeOpacity="0.88"
                      />

                      {spokeAngles.map((deg) => {
                        const rad = (deg * Math.PI) / 180;
                        const x1 = Math.cos(rad) * (w.rimR * 0.25);
                        const y1 = Math.sin(rad) * (w.rimR * 0.25);
                        const x2 = Math.cos(rad + 0.24) * (w.rimR * 0.94);
                        const y2 = Math.sin(rad + 0.24) * (w.rimR * 0.94);
                        const cpx = Math.cos(rad + 0.36) * (w.rimR * 0.62);
                        const cpy = Math.sin(rad + 0.36) * (w.rimR * 0.62);
                        return (
                          <path
                            key={deg}
                            d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cpx.toFixed(1)} ${cpy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`}
                            stroke={primary}
                            strokeWidth="1.6"
                            strokeOpacity="0.86"
                            strokeLinecap="round"
                          />
                        );
                      })}
                    </g>
                  </g>
                );
              })}

              {/* Subtle headlight & taillight contour accents */}
              {vehicle.headlightPaths.map((hp, idx) => (
                <path
                  key={idx}
                  d={hp}
                  stroke={headlightColor}
                  strokeWidth="1.7"
                  fill={headlightColor}
                  fillOpacity="0.16"
                />
              ))}

              {vehicle.taillightPath && (
                <path d={vehicle.taillightPath} fill={taillightColor} fillOpacity="0.72" />
              )}
            </g>

            {/* Understated floor reflection */}
            {vehicle.showReflection && vehicle.reflectionOffset && (
              <g mask="url(#carReflectionMask)">
                <g
                  transform={`translate(0, ${vehicle.reflectionOffset}) scale(1, -0.52)`}
                  opacity="0.52"
                >
                  <path d={vehicle.bodyPath} stroke={accent} strokeWidth="2" />
                  <path d={vehicle.glassPath} stroke={primary} strokeWidth="1.4" />
                  {vehicle.wheels.map((w, idx) => (
                    <circle
                      key={idx}
                      cx={w.cx}
                      cy={w.cy}
                      r={w.tireR}
                      stroke={accent}
                      strokeWidth="1.7"
                    />
                  ))}
                </g>
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
