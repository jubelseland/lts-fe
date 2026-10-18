"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { FontAwesomeIcon } from "@/components/ui/font-awesome-icon";
import { FootprintsIcon } from "@/components/ui/footprints";
import { LayoutGridIcon } from "@/components/ui/layout-grid";
import { PersonStandingIcon } from "@/components/ui/person-standing";
import { ShirtIcon } from "@/components/ui/shirt";

export type CategoryPillItem = {
  id: string;
  label: string;
  icon?: string | null;
};

type CategoryAccent = {
  active: string;
  inactive: string;
};

type AnimatedIconHandle = {
  startAnimation: () => void;
  stopAnimation: () => void;
};

type CategoryIconKind = "grid" | "shirt" | "person" | "footprints" | "fa";

const ICON_SIZE = 14;
const ICON_CLASS = "flex items-center justify-center";

const DEFAULT_ACCENT: CategoryAccent = {
  active: "bg-slate-700 text-white",
  inactive: "bg-slate-100 text-slate-500",
};

const ALL_ACCENT: CategoryAccent = {
  active: "bg-[#4f46e5] text-white",
  inactive: "bg-indigo-50 text-[#4f46e5]",
};

const CATEGORY_ACCENTS: Array<{ matches: string[]; accent: CategoryAccent }> = [
  {
    matches: ["jersey", "shirt", "kaos"],
    accent: {
      active: "bg-orange-500 text-white",
      inactive: "bg-orange-50 text-orange-500",
    },
  },
  {
    matches: ["celana", "shorts", "short", "pants", "training"],
    accent: {
      active: "bg-orange-400 text-white",
      inactive: "bg-orange-50 text-orange-400",
    },
  },
  {
    matches: ["sepatu", "footwear", "shoe"],
    accent: {
      active: "bg-blue-500 text-white",
      inactive: "bg-blue-50 text-blue-500",
    },
  },
  {
    matches: ["accessor", "aksesor"],
    accent: {
      active: "bg-emerald-500 text-white",
      inactive: "bg-emerald-50 text-emerald-600",
    },
  },
];

function getCategoryAccent(id: string, label: string, icon?: string | null) {
  if (id === "all") return ALL_ACCENT;
  const haystack = `${label} ${icon ?? ""}`.toLocaleLowerCase("id-ID");
  return (
    CATEGORY_ACCENTS.find(({ matches }) => matches.some((match) => haystack.includes(match)))
      ?.accent ?? DEFAULT_ACCENT
  );
}

function getCategoryIconKind(id: string, label: string, icon?: string | null): CategoryIconKind {
  if (id === "all") return "grid";
  const haystack = `${id} ${label} ${icon ?? ""}`.toLocaleLowerCase("id-ID");
  if (/(fa-shirt|\bshirt\b|jersey|kaos)/.test(haystack)) return "shirt";
  if (/(person-running|person-standing|running|celana|shorts|pants)/.test(haystack)) return "person";
  if (/(shoe-prints|footprints|sport-shoe|sepatu|shoe|footwear)/.test(haystack)) return "footprints";
  return icon?.trim() ? "fa" : "shirt";
}

export function CategoryPills({
  value,
  onChange,
  items,
}: {
  value: string;
  onChange: (v: string) => void;
  items: CategoryPillItem[];
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1 snap-x">
      {items.map((item) => (
        <CategoryPill
          key={item.id}
          active={value === item.id}
          item={item}
          onSelect={() => onChange(item.id)}
        />
      ))}
    </div>
  );
}

function CategoryPill({
  item,
  active,
  onSelect,
}: {
  item: CategoryPillItem;
  active: boolean;
  onSelect: () => void;
}) {
  const [replay, setReplay] = useState(0);
  const accent = getCategoryAccent(item.id, item.label, item.icon);
  const kind = getCategoryIconKind(item.id, item.label, item.icon);

  return (
    <button
      type="button"
      onClick={() => {
        onSelect();
        setReplay((count) => count + 1);
      }}
      aria-pressed={active}
      className={cn(
        "shrink-0 snap-start inline-flex items-center gap-1.5 rounded-full border text-[13px] font-semibold transition-colors",
        "h-8 pl-1 pr-3",
        active
          ? "bg-white text-slate-800 border-transparent shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300",
      )}
    >
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
          active ? accent.active : accent.inactive,
        )}
      >
        <CategoryIcon active={active} icon={item.icon} kind={kind} replay={replay} />
      </span>
      {item.label}
    </button>
  );
}

function CategoryIcon({
  kind,
  icon,
  active,
  replay,
}: {
  kind: CategoryIconKind;
  icon?: string | null;
  active: boolean;
  replay: number;
}) {
  const ref = useRef<AnimatedIconHandle>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!active || reduceMotion) return;
    ref.current?.startAnimation();
  }, [active, reduceMotion, kind, replay]);

  if (kind === "grid") {
    return <LayoutGridIcon ref={ref} className={ICON_CLASS} size={ICON_SIZE} />;
  }

  if (kind === "shirt") {
    return <ShirtIcon ref={ref} className={ICON_CLASS} size={ICON_SIZE} />;
  }

  if (kind === "person") {
    return <PersonStandingIcon ref={ref} className={ICON_CLASS} size={ICON_SIZE} />;
  }

  if (kind === "footprints") {
    return <FootprintsIcon ref={ref} className={ICON_CLASS} size={ICON_SIZE} />;
  }

  if (icon?.trim()) {
    return (
      <FaGlyph
        active={active}
        icon={icon}
        reduceMotion={Boolean(reduceMotion)}
        replay={replay}
      />
    );
  }

  return <ShirtIcon className={ICON_CLASS} size={ICON_SIZE} />;
}

function FaGlyph({
  icon,
  active,
  replay,
  reduceMotion,
}: {
  icon: string;
  active: boolean;
  replay: number;
  reduceMotion: boolean;
}) {
  return (
    <motion.span
      key={active ? `on-${replay}` : "off"}
      className="inline-flex"
      animate={
        active && !reduceMotion
          ? { scale: [1, 1.22, 1], rotate: [0, -12, 10, 0] }
          : { scale: 1, rotate: 0 }
      }
      initial={false}
      transition={{ duration: 0.45, ease: "easeInOut" }}
    >
      <FontAwesomeIcon icon={icon} className="text-[13px] leading-none" />
    </motion.span>
  );
}
