import { createContext, useContext, useState, type ReactNode } from "react";
import type { BudgetItem, BudgetStatus } from "@/lib/budget";

export type Entry = { number: string; plate: string; vehicle: string; client: string; phone: string; complaints: string[]; notes: string; km: string; fuel: string };
type Budget = { diagnosis: string; parts: BudgetItem[]; labor: BudgetItem[]; notes: string; status: BudgetStatus };
const emptyBudget = (): Budget => ({ diagnosis: "", parts: [], labor: [], notes: "", status: "draft" });
type Session = { entry: Entry | null; budget: Budget; setBudget: React.Dispatch<React.SetStateAction<Budget>>; startEntry: (entry: Entry) => void; clear: () => void };
const OSContext = createContext<Session | null>(null);

export function OSProvider({ children }: { children: ReactNode }) {
  const [entry, setEntry] = useState<Entry | null>(null);
  const [budget, setBudget] = useState<Budget>(emptyBudget);
  const startEntry = (next: Entry) => { setEntry(next); setBudget(emptyBudget()); };
  const clear = () => { setEntry(null); setBudget(emptyBudget()); };
  return <OSContext.Provider value={{ entry, budget, setBudget, startEntry, clear }}>{children}</OSContext.Provider>;
}

export function useOS() {
  const context = useContext(OSContext);
  if (!context) throw new Error("OSProvider ausente");
  return context;
}