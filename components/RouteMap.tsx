'use client';

/**
 * RouteMap
 * A stylised (not to scale) SVG map of Kochi: the Arabian Sea to the west, the
 * backwaters, Fort Kochi, Vyttila and Kakkanad. The route draws itself with
 * stroke-dashoffset and a car dot follows it.
 *
 * SceneText calls setProgress(0..1). Until it does (reduced motion, no JS),
 * the route is shown fully drawn.
 */
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { BRAND } from '@/lib/brand';

export type RouteMapHandle = { setProgress: (k: number) => void };

type Props = { label: string; places: { start: string; mid: string; end: string } };

// Kakkanad (east) -> Vyttila -> Fort Kochi (west), in viewBox units
const ROUTE = 'M352,118 C318,124 300,150 276,170 S226,214 204,222 C180,230 160,214 140,206 C116,196 96,214 70,232';

export const RouteMap = forwardRef<RouteMapHandle, Props>(function RouteMap({ label, places }, ref) {
  const path = useRef<SVGPathElement>(null);
  const car = useRef<SVGGElement>(null);
  const length = useRef(0);
  const last = useRef(-1);

  useImperativeHandle(ref, () => ({
    setProgress(k: number) {
      const p = path.current;
      if (!p || Math.abs(k - last.current) < 0.001) return;
      last.current = k;
      if (!length.current) {
        length.current = p.getTotalLength();
        p.style.strokeDasharray = `${length.current}`;
      }
      const L = length.current;
      p.style.strokeDashoffset = `${L * (1 - k)}`;
      const pt = p.getPointAtLength(L * k);
      car.current?.setAttribute('transform', `translate(${pt.x},${pt.y})`);
    },
  }));

  return (
    <svg viewBox="0 0 400 320" role="img" aria-label={label} className="h-auto w-full">
      <rect width="400" height="320" rx="24" fill={BRAND.panel} />
      {/* Arabian Sea */}
      <path d="M0,24 Q0,0 24,0 L58,0 C48,70 40,150 30,210 C24,250 22,290 26,320 L24,320 Q0,320 0,296 Z" fill="#0c2a44" />
      {/* Backwaters / harbour channel */}
      <path d="M58,0 L96,0 C104,60 120,110 118,160 C116,196 104,226 96,260 C90,286 92,304 96,320 L26,320 C22,290 24,250 30,210 C40,150 48,70 58,0 Z" fill="#103553" opacity=".85" />
      <path d="M118,150 C150,160 170,190 190,250 C196,270 200,300 200,320 L180,320 C178,290 170,250 152,214 C140,190 128,176 116,170 Z" fill="#103553" opacity=".7" />
      {/* Fort Kochi */}
      <path d="M36,212 C52,204 80,206 96,224 C100,240 92,262 74,268 C54,272 40,252 36,212 Z" fill="#1a2440" />
      <g stroke="#ffffff" strokeOpacity=".06" strokeWidth="1.5">
        <path d="M130,40 L380,40 M130,90 L390,90 M150,140 L390,140 M210,190 L390,190 M220,250 L390,250" />
        <path d="M180,20 L190,300 M250,20 L258,300 M320,20 L326,300" />
      </g>
      <path d={ROUTE} fill="none" stroke="#ffffff" strokeOpacity=".12" strokeWidth="9" strokeLinecap="round" />
      <path ref={path} d={ROUTE} fill="none" stroke={BRAND.accent} strokeWidth="5" strokeLinecap="round" />
      <g fontFamily="inherit" fontSize="13" fontWeight="600" fill={BRAND.ink}>
        <circle cx="352" cy="118" r="7" fill={BRAND.ink} />
        <text x="352" y="100" textAnchor="middle">
          {places.start}
        </text>
        <circle cx="204" cy="222" r="5" fill={BRAND.muted} />
        <text x="214" y="244" fill={BRAND.muted}>
          {places.mid}
        </text>
        <circle cx="70" cy="232" r="7" fill={BRAND.accent} />
        <text x="70" y="290" textAnchor="middle">
          {places.end}
        </text>
      </g>
      <text x="16" y="150" fontSize="10" letterSpacing="2" fill="#6f9bff" opacity=".7" transform="rotate(-90 16 150)">
        ARABIAN SEA
      </text>
      <g ref={car} transform="translate(70,232)">
        <circle r="11" fill={BRAND.accent} opacity=".25" />
        <circle r="6" fill={BRAND.accent} stroke={BRAND.night} strokeWidth="2" />
      </g>
    </svg>
  );
});
