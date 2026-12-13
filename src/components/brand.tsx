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

import logoAsset from "@/assets/bluana-logo.webp.asset.json";
import type { CategoryIcon as IconName, Tone } from "@/lib/meetings";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <img
      src={logoAsset.url}
      alt=""
      aria-hidden="true"
      width={512}
      height={512}
      decoding="async"
      className={cn("size-9 shrink-0 rounded-xl object-cover", className)}
    />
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
