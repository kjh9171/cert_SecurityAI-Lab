'use client';

import React, { useMemo } from 'react';
import { ChartDataPoint } from './types';

interface RingChartProps {
  complianceRate: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
}

export function RingChart({ complianceRate, size = 120, strokeWidth = 12, showLabel = true }: RingChartProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - complianceRate / 100);

  const getColor = (rate: number) => {
    if (rate >= 80) return 'var(--accent-cyan)';
    if (rate >= 60) return 'var(--accent-yellow)';
    return 'var(--accent-red)';
  };

  const color = getColor(complianceRate);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90" style={{ width: size, height: size }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="var(--border-default)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        {showLabel && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold tabular-nums text-primary">{complianceRate}</span>
            <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-muted">%</span>
          </div>
        )}
      </div>
      {showLabel && (
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-safe">준수율 스코어</p>
      )}
    </div>
  );
}

interface DomainBarChartProps {
  data: ChartDataPoint[];
  height?: number;
  showGrid?: boolean;
}

export function DomainBarChart({ data, height = 250, showGrid = true }: DomainBarChartProps) {
  const maxValue = useMemo(() => Math.max(...data.map(d => d.value), 100), [data]);
  const barWidth = 100 / (data.length * 2 + 1);

  return (
    <div className="h-full" style={{ height }}>
      <svg viewBox="0 0 400 250" className="w-full h-full" preserveAspectRatio="none">
        {showGrid && (
          <>
            <defs>
              <pattern id="grid-pattern" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="var(--bg-hover)" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="400" height="250" fill="url(#grid-pattern)" />
          </>
        )}
        <g transform="translate(40, 20)">
          {data.map((item, index) => {
            const x = index * (400 / data.length) + 20;
            const barHeight = (item.value / maxValue) * 200;
            const y = 220 - barHeight;

            return (
              <g key={item.name} transform={`translate(${x}, 0)`}>
                <rect
                  x="0"
                  y={y}
                  width={Math.max(barWidth * 300, 30)}
                  height={barHeight}
                  fill="rgba(237,237,239,0.75)"
                  rx={0}
                  ry={0}
                  className="transition-all duration-500"
                />
                <text
                  x={(barWidth * 300) / 2}
                  y={235}
                  textAnchor="middle"
                  fontSize="9"
                  fill="rgba(255,255,255,0.45)"
                  className="font-medium"
                >
                  {item.domain || item.name}
                </text>
                <text
                  x={(barWidth * 300) / 2}
                  y={y - 5}
                  textAnchor="middle"
                  fontSize="10"
                  fill="rgba(237,237,239,0.85)"
                  className="font-bold"
                >
                  {item.value}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

interface AreaRadarChartProps {
  data: ChartDataPoint[];
  height?: number;
  multiYearData?: Record<number, ChartDataPoint[]>;
  currentYear?: number;
}

export function AreaRadarChart({ 
  data, 
  height = 350, 
  multiYearData = {}, 
  currentYear = new Date().getFullYear() 
}: AreaRadarChartProps) {
  const allAreas = useMemo(() => {
    const set = new Set<string>();
    data.forEach(d => set.add(d.domain || d.name));
    Object.values(multiYearData).forEach(yearData => {
      yearData.forEach(d => set.add(d.domain || d.name));
    });
    return Array.from(set);
  }, [data, multiYearData]);

  const years = useMemo(() => [currentYear, ...Object.keys(multiYearData).map(Number).filter(y => y !== currentYear)], [multiYearData, currentYear]);
  const YEAR_COLORS = ['var(--accent-cyan)', 'var(--accent-blue)', 'var(--accent-yellow)', 'var(--accent-red)', 'var(--accent-purple)', 'var(--accent-cyan)'];

  const centerX = 200;
  const centerY = height / 2;
  const maxRadius = Math.min(centerX, centerY) - 30;

  const getPoint = (angle: number, radius: number) => ({
    x: centerX + radius * Math.cos(angle),
    y: centerY + radius * Math.sin(angle),
  });

  return (
    <div className="w-full" style={{ height }}>
      <svg viewBox={'0 0 400 ' + height} className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <pattern id="radar-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="10" r="1" fill="rgba(255,255,255,0.1)" />
          </pattern>
        </defs>

        <g transform="translate(0, 0)">
          <circle cx={centerX} cy={centerY} r={maxRadius} fill="url(#radar-grid)" />

          {years.map((year, yearIndex) => {
            const yearData = year === currentYear ? data : multiYearData[year] || [];
            const color = YEAR_COLORS[yearIndex % YEAR_COLORS.length];
            const opacity = year === currentYear ? 0.14 : 0.08;

            const points = allAreas.map((area, i) => {
              const areaData = yearData.find(d => (d.domain || d.name) === area);
              const value = areaData?.value ?? 0;
              const radius = (value / 100) * maxRadius;
              const angle = (i / allAreas.length) * 2 * Math.PI - Math.PI / 2;
              const point = getPoint(angle, radius);
              return `${point.x},${point.y}`;
            }).join(' ');

            return (
              <polygon
                key={year}
                points={points}
                fill={color}
                fillOpacity={opacity}
                stroke={color}
                strokeWidth={1.5}
                strokeOpacity={0.8}
                className="transition-all duration-300"
              />
            );
          })}

          {allAreas.map((area, i) => {
            const angle = (i / allAreas.length) * 2 * Math.PI - Math.PI / 2;
            const labelRadius = maxRadius + 25;
            const labelPoint = getPoint(angle, labelRadius);
            const textAnchor = angle > -Math.PI / 2 && angle < Math.PI / 2 ? 'start' : 'end';
            const dx = angle > -Math.PI / 2 && angle < Math.PI / 2 ? 5 : -5;

            return (
              <g key={area}>
                <line
                  x1={centerX}
                  y1={centerY}
                  x2={centerX + Math.cos(angle) * maxRadius}
                  y2={centerY + Math.sin(angle) * maxRadius}
                  stroke="var(--border-default)"
                  strokeWidth={1}
                />
                <text
                  x={labelPoint.x + dx}
                  y={labelPoint.y + 4}
                  textAnchor={textAnchor}
                  fontSize="9"
                  fill="rgba(255,255,255,0.45)"
                  className="font-medium"
                  dominantBaseline="middle"
                >
                  {area}
                </text>
              </g>
            );
          })}

          {[20, 40, 60, 80, 100].map(level => (
            <circle
              key={level}
              cx={centerX}
              cy={centerY}
              r={(level / 100) * maxRadius}
              fill="none"
              stroke="var(--bg-hover)"
              strokeWidth={0.5}
              strokeDasharray="2 2"
            />
          ))}
        </g>
      </svg>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {years.map((year, i) => (
          <span key={year} className="flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.1em] text-safe">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: YEAR_COLORS[i % YEAR_COLORS.length] }} />
            {year}년
          </span>
        ))}
      </div>
    </div>
  );
}

interface CompliancePieChartProps {
  data: ChartDataPoint[];
  size?: number;
}

export function CompliancePieChart({ data, size = 250 }: CompliancePieChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = size / 2 - 20;
  const viewBox = '0 0 ' + size + ' ' + size;

  if (total === 0) {
    return (
      <div className="flex items-center justify-center" style={{ width: size, height: size }}>
        <span className="text-[12px] text-muted">데이터 없음</span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox={viewBox} className="transform -rotate-90" style={{ width: size, height: size }}>
        {data.map((segment, index) => {
          const percentage = segment.value / total;
          const strokeDasharray = 2 * Math.PI * radius;
          const strokeDashoffset = strokeDasharray * (1 - percentage);
          const prevPercentage = data.slice(0, index).reduce((sum, d) => sum + d.value, 0) / total;
          const rotateOffset = prevPercentage * 360;

          return (
            <circle
              key={segment.name}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke={segment.color}
              strokeWidth={30}
              strokeDasharray={strokeDasharray}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="butt"
              transform={'rotate(' + (rotateOffset * 3.6 - 90) + ' ' + size / 2 + ' ' + size / 2 + ')'}
              className="transition-all duration-1000 ease-out"
            />
          );
        })}
      </svg>
    </div>
  );
}
