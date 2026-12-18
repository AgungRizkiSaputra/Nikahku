'use client';

import React, { useMemo, useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { TrendingUp } from 'lucide-react';
import { Invitation, Payment } from '@/types';

type ChartMetric = 'revenue' | 'payments' | 'invitations';
type ChartRange = '7d' | '14d' | '6m';

interface ChartPoint {
  label: string;
  fullLabel: string;
  value: number;
  secondaryCount: number;
}

interface AdminWavyChartProps {
  payments: Payment[];
  invitations: Invitation[];
}

function buildSmoothSvgPath(points: { x: number; y: number }[]): {
  linePath: string;
  areaPath: string;
} {
  if (points.length === 0) return { linePath: '', areaPath: '' };
  if (points.length === 1) {
    const p = points[0];
    return {
      linePath: `M ${p.x} ${p.y}`,
      areaPath: `M ${p.x} ${p.y} L ${p.x} 220 L ${p.x} 220 Z`,
    };
  }

  // Smooth cubic Bezier spline (Catmull-Rom to Bezier conversion, tension = 0.22)
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  const tension = 0.22;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  const last = points[points.length - 1];
  const first = points[0];
  const areaPath = `${d} L ${last.x.toFixed(2)} 220 L ${first.x.toFixed(2)} 220 Z`;

  return { linePath: d, areaPath };
}

export function AdminWavyChart({ payments, invitations }: AdminWavyChartProps) {
  const [metric, setMetric] = useState<ChartMetric>('revenue');
  const [range, setRange] = useState<ChartRange>('7d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);

  const series = useMemo<ChartPoint[]>(() => {
    const now = new Date();
    const points: ChartPoint[] = [];

    if (range === '6m') {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = d.getFullYear();
        const month = d.getMonth();
        const label = d.toLocaleDateString('id-ID', { month: 'short' });
        const fullLabel = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

        if (metric === 'invitations') {
          const matched = invitations.filter((inv) => {
            const dt = new Date(inv.created_at);
            return dt.getFullYear() === year && dt.getMonth() === month;
          });
          points.push({ label, fullLabel, value: matched.length, secondaryCount: matched.length });
        } else {
          const matched = payments.filter((pay) => {
            const dt = new Date(pay.created_at);
            return dt.getFullYear() === year && dt.getMonth() === month;
          });
          const settled = matched.filter((p) => p.status === 'settled');
          const value =
            metric === 'revenue'
              ? settled.reduce((sum, p) => sum + p.amount, 0)
              : matched.length;
          points.push({ label, fullLabel, value, secondaryCount: matched.length });
        }
      }
      return points;
    }

    const daysCount = range === '14d' ? 14 : 7;
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);

      const label = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      const fullLabel = d.toLocaleDateString('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

      const inDay = (iso: string) => {
        const ts = new Date(iso).getTime();
        return ts >= d.getTime() && ts < nextD.getTime();
      };

      if (metric === 'invitations') {
        const matched = invitations.filter((inv) => inDay(inv.created_at));
        points.push({ label, fullLabel, value: matched.length, secondaryCount: matched.length });
      } else {
        const matched = payments.filter((pay) => inDay(pay.created_at));
        const settled = matched.filter((p) => p.status === 'settled');
        const value =
          metric === 'revenue'
            ? settled.reduce((sum, p) => sum + p.amount, 0)
            : matched.length;
        points.push({ label, fullLabel, value, secondaryCount: matched.length });
      }
    }

    return points;
  }, [payments, invitations, metric, range]);

  const width = 760;
  const padLeft = 58;
  const padRight = 24;
  const padTop = 24;
  const plotBottom = 220;
  const plotHeight = plotBottom - padTop;

  const maxVal = useMemo(() => {
    const rawMax = Math.max(...series.map((s) => s.value), 0);
    if (rawMax === 0) return metric === 'revenue' ? 150000 : 4;
    return Math.ceil(rawMax * 1.18);
  }, [series, metric]);

  const coords = useMemo(() => {
    const usableW = width - padLeft - padRight;
    return series.map((pt, idx) => {
      const x =
        series.length === 1
          ? padLeft + usableW / 2
          : padLeft + (idx / (series.length - 1)) * usableW;
      const ratio = maxVal > 0 ? pt.value / maxVal : 0;
      const y = plotBottom - ratio * plotHeight;
      return { x, y, ...pt };
    });
  }, [series, maxVal, plotHeight]);

  const { linePath, areaPath } = useMemo(() => buildSmoothSvgPath(coords), [coords]);

  useEffect(() => {
    if (typeof window === 'undefined' || !pathRef.current || !linePath) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = pathRef.current;
    const len = el.getTotalLength();

    if (prefersReduced) {
      el.style.strokeDasharray = 'none';
      el.style.strokeDashoffset = '0';
      return;
    }

    gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
    const tween = gsap.to(el, {
      strokeDashoffset: 0,
      duration: 0.9,
      ease: 'power2.out',
    });

    return () => {
      tween.kill();
    };
  }, [linePath]);

  const totalValue = series.reduce((sum, pt) => sum + pt.value, 0);
  const peakValue = Math.max(...series.map((pt) => pt.value), 0);
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  const formatMetricValue = (val: number) => {
    if (metric === 'revenue') return `Rp ${val.toLocaleString('id-ID')}`;
    if (metric === 'payments') return `${val} transaksi`;
    return `${val} undangan`;
  };

  const formatAxisTick = (val: number) => {
    if (metric === 'revenue') {
      if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}jt`;
      if (val >= 1_000) return `${Math.round(val / 1_000)}rb`;
      return `${val}`;
    }
    return `${Math.round(val)}`;
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    y: plotBottom - ratio * plotHeight,
    label: formatAxisTick(maxVal * ratio),
  }));

  return (
    <div className="p-6 sm:p-8 bg-white border border-[#DFD5C7] space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E5DDD0]">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#8C6239] font-semibold block">
            Analitik Kurva Atelier
          </span>
          <h3 className="text-xl font-bodoni font-bold text-[#1A1714] flex items-center gap-2 mt-0.5">
            <TrendingUp className="w-4 h-4 text-[#8C6239]" />
            <span>Grafik Tren Pendapatan &amp; Aktivitas</span>
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#DFD5C7] bg-[#FAF7F2] p-0.5">
            {(
              [
                { id: 'revenue', label: 'Pendapatan' },
                { id: 'payments', label: 'Pembayaran' },
                { id: 'invitations', label: 'Undangan' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMetric(item.id);
                  setHoveredIdx(null);
                }}
                className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer ${
                  metric === item.id
                    ? 'bg-[#1A1714] text-[#FAF7F2]'
                    : 'text-[#6B5F52] hover:text-[#1A1714]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="inline-flex border border-[#DFD5C7] bg-[#FAF7F2] p-0.5">
            {(
              [
                { id: '7d', label: '7 Hari' },
                { id: '14d', label: '14 Hari' },
                { id: '6m', label: '6 Bulan' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setRange(item.id);
                  setHoveredIdx(null);
                }}
                className={`px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer ${
                  range === item.id
                    ? 'bg-[#8C6239] text-white'
                    : 'text-[#6B5F52] hover:text-[#1A1714]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3.5 bg-[#FAF7F2] border border-[#E5DDD0]">
          <span className="text-[10px] uppercase tracking-[0.15em] text-[#6B5F52] block">
            Total Periode Ini
          </span>
          <p className="text-lg font-bodoni text-[#1A1714] mt-0.5">
            {formatMetricValue(totalValue)}
          </p>
        </div>
        <div className="p-3.5 bg-[#FAF7F2] border border-[#E5DDD0]">
          <span className="text-[10px] uppercase tracking-[0.15em] text-[#6B5F52] block">
            Puncak Tertinggi
          </span>
          <p className="text-lg font-bodoni text-[#8C6239] mt-0.5">
            {formatMetricValue(peakValue)}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 p-3.5 bg-[#FAF7F2] border border-[#E5DDD0]">
          <span className="text-[10px] uppercase tracking-[0.15em] text-[#6B5F52] block">
            Titik Dipilih
          </span>
          <p className="text-sm font-semibold text-[#1A1714] mt-1 truncate">
            {activePoint
              ? `${activePoint.fullLabel}: ${formatMetricValue(activePoint.value)}`
              : 'Arahkan kursor ke titik kurva'}
          </p>
        </div>
      </div>

      {/* Smooth Wavy Spline SVG */}
      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} 255`}
          className="w-full min-w-[540px] h-auto select-none overflow-visible"
          role="img"
          aria-label="Grafik tren berkelok dashboard admin"
        >
          <defs>
            <linearGradient id="mavenaWavyArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8C6239" stopOpacity="0.26" />
              <stop offset="75%" stopColor="#C49E65" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#FAF7F2" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid & Y Labels */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="#E5DDD0"
                strokeDasharray={idx === 0 ? undefined : '4 4'}
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-[#6B5F52] text-[10px] font-mono"
              >
                {tick.label}
              </text>
            </g>
          ))}

          {/* Area Fill */}
          {areaPath && <path d={areaPath} fill="url(#mavenaWavyArea)" />}

          {/* Smooth Wavy Line */}
          {linePath && (
            <path
              ref={pathRef}
              d={linePath}
              fill="none"
              stroke="#8C6239"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Active vertical guide */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={padTop}
              x2={activePoint.x}
              y2={plotBottom}
              stroke="#C49E65"
              strokeDasharray="3 3"
              strokeWidth="1.2"
            />
          )}

          {/* Data Nodes + X-axis Labels */}
          {coords.map((pt, idx) => {
            const isHovered = hoveredIdx === idx;
            const showXLabel = range !== '14d' || idx % 2 === 0 || idx === coords.length - 1;
            return (
              <g
                key={pt.fullLabel}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {showXLabel && (
                  <text
                    x={pt.x}
                    y={242}
                    textAnchor="middle"
                    className={`text-[10px] ${
                      isHovered ? 'fill-[#1A1714] font-semibold' : 'fill-[#6B5F52]'
                    }`}
                  >
                    {pt.label}
                  </text>
                )}

                {/* Invisible larger hit target */}
                <circle cx={pt.x} cy={pt.y} r={16} fill="transparent" />

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 3.5}
                  fill={isHovered ? '#1A1714' : '#FAF7F2'}
                  stroke={isHovered ? '#C49E65' : '#8C6239'}
                  strokeWidth={isHovered ? 2.5 : 2}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
