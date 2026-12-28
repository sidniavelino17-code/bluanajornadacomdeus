import { createContext, useContext, useState, type ReactNode } from "react";
import { readDashboard, type Dashboard } from "@/lib/dashboard";

const Context = createContext<{
  prefs: Dashboard;
  save: (next: Dashboard) => void;
  failed: boolean;
} | null>(null);

export function DashboardProvider({ id, children }: { id: string; children: ReactNode }) {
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
  return <Context.Provider value={{ prefs, save, failed }}>{children}</Context.Provider>;
}

export function useDashboard() {
  return useContext(Context)!;
}
