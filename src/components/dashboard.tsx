import { createContext, useContext, useState } from "react";
import { readDashboard, type Dashboard } from "@/lib/dashboard";

export const DashboardContext = createContext<{
  prefs: Dashboard;
  save: (next: Dashboard) => void;
  failed: boolean;
} | null>(null);

export function useDashboardState(id: string) {
  const key = "bluana:painel:1:" + id;
  const [prefs, set] = useState(() => {
    try { return readDashboard(localStorage.getItem(key)); }
    catch { return readDashboard(null); }
  });
  const [failed, error] = useState(false);
  function save(next: Dashboard) {
    set(next);
    try { localStorage.setItem(key, JSON.stringify(next)); error(false); }
    catch { error(true); }
  }
  return { prefs, save, failed };
}

export function useDashboard() {
  return useContext(DashboardContext)!;
}
