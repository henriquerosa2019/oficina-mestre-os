import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOS } from "@/components/os-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nova OS — Oficina Mestre" },
      { name: "description", content: "Entrada rápida de ordem de serviço para veículos no pátio da oficina." },
      { property: "og:title", content: "Nova OS — Oficina Mestre" },
      { property: "og:description", content: "Dê entrada no veículo em menos de 1 minuto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NovaOS,
});

const QUEIXAS = ["Revisão", "Troca de óleo", "Freio", "Barulho", "Suspensão", "Motor falhando", "Ar-condicionado", "Elétrica", "Luz no painel", "Pneu"];
const COMBUSTIVEL = ["Reserva", "1/4", "1/2", "3/4", "Cheio"];

function NovaOS() {
  const { startEntry, clear } = useOS();
  const [placa, setPlaca] = useState("");
  const [veiculo, setVeiculo] = useState("");
  const [cliente, setCliente] = useState("");
  const [telefone, setTelefone] = useState("");
  const [queixas, setQueixas] = useState<string[]>([]);
  const [obs, setObs] = useState("");
  const [km, setKm] = useState("");
  const [comb, setComb] = useState("1/2");
  const [salva, setSalva] = useState<string | null>(null);

  const placaOk = placa.replace(/[^A-Z0-9]/g, "").length === 7;
  const pronto = placaOk && cliente.trim() && (queixas.length > 0 || obs.trim());

  const toggle = (q: string) => setQueixas((a) => (a.includes(q) ? a.filter((x) => x !== q) : [...a, q]));
  const reset = () => { clear(); setPlaca(""); setVeiculo(""); setCliente(""); setTelefone(""); setQueixas([]); setObs(""); setKm(""); setComb("1/2"); setSalva(null); };

  if (salva) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="w-full max-w-md text-center space-y-6">
          <div className="mx-auto size-20 rounded-full bg-primary text-primary-foreground grid place-items-center text-4xl font-bold">✓</div>
          <div>
            <p className="text-muted-foreground">Veículo no pátio</p>
            <h1 className="font-display text-4xl font-bold">{salva}</h1>
            <p className="mt-2 plate inline-block">{placa}</p>
          </div>
          <Button asChild className="h-14 w-full whitespace-normal font-display text-xl font-bold"><Link to="/orcamento">Diagnóstico e orçamento <ArrowRight /></Link></Button>
          <Button onClick={reset} variant="ghost" className="w-full">+ Nova entrada</Button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background pb-32">
      <header className="sticky top-0 z-10 bg-surface border-b border-border px-5 py-4">
        <p className="text-xs uppercase tracking-widest text-primary font-bold">Oficina Mestre</p>
        <h1 className="font-display text-2xl font-bold text-surface-foreground">Nova OS</h1>
      </header>

      <form className="mx-auto max-w-xl px-5 py-6 space-y-8" onSubmit={(e) => { e.preventDefault(); if (pronto) { const number = `OS-${Math.floor(1000 + Math.random() * 9000)}`; startEntry({ number, plate: placa, vehicle: veiculo, client: cliente, phone: telefone, complaints: queixas, notes: obs, km, fuel: comb }); setSalva(number); } }}>
        <Step n={1} title="Placa">
          <input
            autoFocus value={placa} maxLength={8} placeholder="ABC1D23"
            onChange={(e) => setPlaca(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))}
            className="plate-input" aria-label="Placa"
          />
          <input value={veiculo} onChange={(e) => setVeiculo(e.target.value)} placeholder="Modelo (ex: Gol 1.6 prata)" className="field mt-3" />
        </Step>

        <Step n={2} title="Cliente">
          <input value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nome do cliente" className="field" />
          <input value={telefone} onChange={(e) => setTelefone(e.target.value)} inputMode="tel" placeholder="WhatsApp (opcional)" className="field mt-3" />
        </Step>

        <Step n={3} title="O que o cliente relatou?">
          <div className="flex flex-wrap gap-2">
            {QUEIXAS.map((q) => (
              <Button type="button" key={q} onClick={() => toggle(q)} aria-pressed={queixas.includes(q)} variant="outline" className={queixas.includes(q) ? "chip chip-on h-auto" : "chip h-auto"}>{q}</Button>
            ))}
          </div>
          <textarea value={obs} onChange={(e) => setObs(e.target.value)} rows={3} placeholder="Detalhes (opcional)" className="field mt-3" />
        </Step>

        <Step n={4} title="Chegada do veículo" optional>
          <input value={km} onChange={(e) => setKm(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="KM no painel" className="field" />
          <p className="text-sm text-muted-foreground mt-4 mb-2">Combustível</p>
          <div className="grid grid-cols-5 gap-1">
            {COMBUSTIVEL.map((c) => (
              <Button type="button" key={c} onClick={() => setComb(c)} aria-pressed={comb === c} variant="outline" className={comb === c ? "seg seg-on h-auto px-0" : "seg h-auto px-0"}>{c}</Button>
            ))}
          </div>
        </Step>

        <div className="fixed inset-x-0 bottom-0 bg-background/95 backdrop-blur border-t border-border p-4">
          <div className="mx-auto max-w-xl">
            <Button type="submit" disabled={!pronto} className="h-14 w-full font-display text-xl font-bold uppercase">
              {pronto ? "Dar entrada no pátio" : !placaOk ? "Informe a placa" : !cliente.trim() ? "Informe o cliente" : "Marque o problema"}
            </Button>
          </div>
        </div>
      </form>
    </main>
  );
}

function Step({ n, title, optional, children }: { n: number; title: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="flex items-center gap-3 mb-3 font-display text-lg font-bold">
        <span className="size-7 rounded-full bg-primary text-primary-foreground grid place-items-center text-sm">{n}</span>
        {title}
        {optional && <span className="text-xs font-normal text-muted-foreground">opcional</span>}
      </h2>
      {children}
    </section>
  );
}
