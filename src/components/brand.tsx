import {
  Clock,
  Flame,
  Gift,
  HandHeart,
  PartyPopper,
  Rocket,
  Sparkles,
  Sunrise,
  Zap,
  type LucideIcon,
} from "lucide-react";

import type { CategoryIcon as IconName, Tone } from "@/lib/meetings";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={cn("size-9", className)} aria-hidden="true">
      <defs>
        <linearGradient id="bluana-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--background)" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill="url(#bluana-g)" />
      <g fill="var(--gold)">
        <rect x="112" y="216" width="48" height="160" rx="24" />
        <rect x="192" y="136" width="48" height="240" rx="24" />
        <rect x="272" y="176" width="48" height="200" rx="24" />
        <rect x="352" y="256" width="48" height="120" rx="24" />
      </g>
    </svg>
  );
}

export const TONE: Record<Tone, { text: string; bg: string; border: string; dot: string }> = {
  amber: {
    text: "text-tone-amber",
    bg: "bg-tone-amber/12",
    border: "border-tone-amber/35",
    dot: "bg-tone-amber",
  },
  blue: {
    text: "text-tone-blue",
    bg: "bg-tone-blue/12",
    border: "border-tone-blue/35",
    dot: "bg-tone-blue",
  },
  violet: {
    text: "text-tone-violet",
    bg: "bg-tone-violet/12",
    border: "border-tone-violet/35",
    dot: "bg-tone-violet",
  },
  rose: {
    text: "text-tone-rose",
    bg: "bg-tone-rose/12",
    border: "border-tone-rose/35",
    dot: "bg-tone-rose",
  },
  emerald: {
    text: "text-tone-emerald",
    bg: "bg-tone-emerald/12",
    border: "border-tone-emerald/35",
    dot: "bg-tone-emerald",
  },
};

const ICONS: Record<IconName, LucideIcon> = {
  clock: Clock,
  sunrise: Sunrise,
  gift: Gift,
  flame: Flame,
  sparkles: Sparkles,
  hands: HandHeart,
  rocket: Rocket,
  zap: Zap,
  party: PartyPopper,
};

export function CategoryIcon({ name, className }: { name: IconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} aria-hidden="true" />;
}
