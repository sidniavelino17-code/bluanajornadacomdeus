import { useState } from "react";

import { Slider } from "@/components/ui/slider";
import { usePlayer, useProgress } from "@/lib/player";
import { formatTime } from "@/lib/queue";

export function SeekBar() {
  const { seek } = usePlayer();
  const { currentTime, duration } = useProgress();
  const [drag, setDrag] = useState<number | null>(null);
  const shown = drag ?? currentTime;
  return (
    <div>
      <Slider
        aria-label="Progresso da música"
        min={0}
        max={duration > 0 ? duration : 1}
        step={1}
        value={[Math.min(shown, duration > 0 ? duration : 1)]}
        disabled={duration <= 0}
        onValueChange={(v) => setDrag(v[0] ?? 0)}
        onValueCommit={(v) => {
          seek(v[0] ?? 0);
          setDrag(null);
        }}
      />
      <div className="mt-2 flex justify-between text-xs tabular-nums text-muted-foreground">
        <span data-testid="time-current">{formatTime(shown)}</span>
        <span data-testid="time-total">{formatTime(duration)}</span>
      </div>
    </div>
  );
}
