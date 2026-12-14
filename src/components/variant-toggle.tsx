import { Mic2, Piano, Music2 } from "lucide-react";

import { usePlayer } from "@/lib/player";
import { cn } from "@/lib/utils";

/** Operator-controlled selection of the voice, backing or uploaded chorus. */
export function VariantToggle({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const { current, variant, setVariant } = usePlayer();
  if (!current) return null;
  const options = [
    { id: "voz" as const, label: "Música", icon: Mic2, available: !!current.audio_path },
    { id: "fundo" as const, label: "Fundo", icon: Piano, available: !!current.backing_path },
    { id: "refrao" as const, label: "Refrão", icon: Music2, available: !!current.chorus_path },
  ];
  return (
    <div
      role="group"
      aria-label="Versão em reprodução"
      className={cn(
        "inline-grid grid-cols-3 gap-1 rounded-full border border-border bg-background/60 p-1",
        size === "lg" && "w-full",
      )}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-label={o.label}
          aria-pressed={variant === o.id}
          disabled={!o.available}
          onClick={() => setVariant(o.id)}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
            size === "sm" && "h-8 px-2.5 text-xs",
            size === "md" && "min-h-10 min-w-0 flex-col gap-1 px-2 py-2 text-sm sm:flex-row sm:px-4",
            size === "lg" && "min-h-14 min-w-0 flex-col gap-1 px-2 py-2 text-sm sm:flex-row sm:text-base",
            variant === o.id
              ? o.id === "fundo"
                ? "bg-gold text-background"
                : "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <o.icon className={size === "sm" ? "size-3.5 shrink-0" : "size-4 shrink-0"} aria-hidden="true" />
          <span className={size === "sm" ? "hidden sm:inline" : undefined}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
