import { useState } from "react";
import { PanelsTopLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const key = "bluana:agenda-layout";
export function useAgendaLayout() {
  const [simple, setSimple] = useState(() => {
    try { return localStorage.getItem(key) === "simple"; } catch { return false; }
  });
  const label = simple ? "Usar layout clássico" : "Usar layout simples";
  const toggle = (
    <Button variant="outline" size="sm" className="float-right ml-2 h-10 rounded-full px-3 text-xs"
      aria-label={label} title={label} onClick={() => {
        setSimple(!simple);
        try { localStorage.setItem(key, simple ? "classic" : "simple"); } catch { /* session only */ }
      }}>
      <PanelsTopLeft /> {simple ? "Clássico" : "Simples"}
    </Button>
  );
  return { simple, toggle };
}
