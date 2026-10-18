"use client";

import React from "react";
import {
  ATTENDANCE_EMPTY_COLOR,
  type CoachAttendanceSlice,
  type CoachAttendanceSliceId,
} from "../_utils/attendance-summary.types";

const SIZE = 220;
const CENTER = SIZE / 2;
const RADIUS = 76;
const STROKE = 22;
const ACTIVE_STROKE = 26;
const HIT_STROKE = 40;
const GAP_DEG = 18;

function polar(degree: number) {
  const radian = ((degree - 90) * Math.PI) / 180;
  return {
    x: CENTER + RADIUS * Math.cos(radian),
    y: CENTER + RADIUS * Math.sin(radian),
  };
}

function arcPath(startDeg: number, endDeg: number) {
  const start = polar(startDeg);
  const end = polar(endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function buildArcs(slices: CoachAttendanceSlice[], totalSessions: number) {
  const active = slices.filter((slice) => slice.value > 0);
  const recorded = active.reduce((sum, slice) => sum + slice.value, 0);
  const total = Math.max(totalSessions, recorded);
  if (total === 0 || active.length === 0) return [];

  const unit = 360 / total;
  let cursor = 0;

  return active.map((slice) => {
    const span = slice.value * unit;
    const sweep = Math.max(span - GAP_DEG, 10);
    const start = cursor + (span - sweep) / 2;
    const end = start + sweep;
    cursor += span;
    return { ...slice, start, end };
  });
}

interface GappedDonutProps {
  slices: CoachAttendanceSlice[];
  totalSessions: number;
  label: string;
  caption: string;
  description?: string;
  selectedId: CoachAttendanceSliceId | null;
  onSelect: (id: CoachAttendanceSliceId) => void;
}

export function GappedDonut({
  slices,
  totalSessions,
  label,
  caption,
  description = "Ringkasan Kehadiran",
  selectedId,
  onSelect,
}: GappedDonutProps) {
  const arcs = buildArcs(slices, totalSessions);
  const hasSelection = selectedId !== null;

  return (
    <div className="relative mx-auto size-[220px]">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="size-full overflow-visible"
        role="img"
        aria-label={description}
      >
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke={ATTENDANCE_EMPTY_COLOR}
          strokeWidth={STROKE}
        />
        {arcs.map((arc) => {
          const selected = selectedId === arc.id;
          const dimmed = hasSelection && !selected;
          const path = arcPath(arc.start, arc.end);

          return (
            <g
              key={arc.id}
              className="origin-center cursor-pointer touch-manipulation transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none"
              style={{
                transformOrigin: `${CENTER}px ${CENTER}px`,
                transform: selected ? "scale(1.08)" : "scale(1)",
                opacity: dimmed ? 0.38 : 1,
              }}
            >
              {selected && (
                <path
                  d={path}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={ACTIVE_STROKE + 6}
                  strokeLinecap="round"
                  opacity={0.28}
                />
              )}
              <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth={HIT_STROKE}
                strokeLinecap="round"
                className="cursor-pointer"
                onClick={() => onSelect(arc.id)}
              />
              <path
                d={path}
                fill="none"
                stroke={arc.color}
                strokeWidth={selected ? ACTIVE_STROKE : STROKE}
                strokeLinecap="round"
                className={`pointer-events-none transition-[filter,stroke-width] duration-200 ease-out motion-reduce:transition-none ${
                  selected ? "brightness-125 saturate-125" : ""
                }`}
              />
            </g>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-[42px] flex flex-col items-center justify-center rounded-full bg-white text-center shadow-xs">
        <p className="text-[34px] font-black leading-none tracking-tight text-slate-900 tabular-nums">
          {label}
        </p>
        <p className="mt-1.5 text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
          {caption}
        </p>
      </div>
    </div>
  );
}
