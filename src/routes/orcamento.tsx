import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Clock3, Plus, Trash2, Wrench, MessageCircle, Printer, Pencil, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOS } from "@/components/os-context";
import { approveStatus, canReview, currency, itemTotal, moneyToCents, totalItems, whatsappUrl, type BudgetItem } from "@/lib/budget";

export const Route = createFileRoute("/orcamento")({
  head: () => ({ meta: [
    { title: "Diagnóstico e orçamento — Oficina Mestre" },
    { name: "description", content: "Diagnóstico do veículo, orçamento de peças e mão de obra e apresentação para aprovação do cliente." },
    { property: "og:title", content: "Diagnóstico e orçamento — Oficina Mestre" },
    { property: "og:description", content: "Prepare o orçamento da OS e apresente ao cliente antes de iniciar o reparo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Orcamento,
});

const DEFECTS = ["Pastilhas gastas", "Vazamento de óleo", "Folga na suspensão", "Bateria fraca", "Falha na ignição", "Pneu desgastado"];
const newItem = (): BudgetItem => ({ id: crypto.randomUUID(), description: "", quantity: "1", price: "" });

function Orcamento() {
  const { entry, budget, setBudget } = useOS();
  const [review, setReview] = useState(false);
  const [phone, setPhone] = useState(entry?.phone ?? "");
  const [approvalDialog, setApprovalDialog] = useState(false);
  const [presentDialog, setPresentDialog] = useState(false);
  const partsTotal = totalItems(budget.parts);
  const laborTotal = totalItems(budget.labor);
  const total = partsTotal + laborTotal;
  const ready = canReview(budget.diagnosis, budget.parts, budget.labor);
  const inReview = review || budget.status !== "draft";

  if (!entry) return <main className="min-h-screen bg-background px-5 py-16"><div className="mx-auto max-w-xl space-y-5"><Wrench className="size-10 text-primary" /><h1 className="font-display text-3xl font-bold">Diagnóstico e orçamento</h1><p className="text-muted-foreground">Nenhum veículo selecionado.</p><Button asChild className="h-12"><Link to="/">Nova OS <ArrowRight /></Link></Button></div></main>;

  const patchItem = (kind: "parts" | "labor", id: string, key: keyof BudgetItem, value: string) => setBudget(b => ({ ...b, [kind]: b[kind].map(item => item.id === id ? { ...item, [key]: value } : item) }));
  const removeItem = (kind: "parts" | "labor", id: string) => setBudget(b => ({ ...b, [kind]: b[kind].filter(item => item.id !== id) }));
  const addItem = (kind: "parts" | "labor") => setBudget(b => ({ ...b, [kind]: [...b[kind], newItem()] }));
  const addDefect = (defect: string) => setBudget(b => ({ ...b, diagnosis: b.diagnosis.trim() ? `${b.diagnosis.trim()}\n${defect}` : defect }));
  const lineText = (item: BudgetItem) => `${item.description} — ${item.quantity} × ${currency(moneyToCents(item.price))} = ${currency(itemTotal(item))}`;
  const message = [
    `*Oficina Mestre | Orçamento ${entry.number}*`,
    `Cliente: ${entry.client}`, `Veículo: ${entry.plate}${entry.vehicle ? ` · ${entry.vehicle}` : ""}`,
    `\n*Diagnóstico*\n${budget.diagnosis}`,
    ...(budget.parts.length ? [`\n*Peças*`, ...budget.parts.map(lineText), `Subtotal: ${currency(partsTotal)}`] : []),
    ...(budget.labor.length ? [`\n*Mão de obra*`, ...budget.labor.map(i => `${i.description}: ${currency(itemTotal(i))}`), `Subtotal: ${currency(laborTotal)}`] : []),
    `\n*Total: ${currency(total)}*`,
    ...(budget.notes.trim() ? [`\nObservações: ${budget.notes}`] : []),
    "\nAguardamos sua aprovação deste orçamento antes de iniciar o serviço. Você autoriza o reparo neste valor?",
  ].join("\n");
  const whatsapp = whatsappUrl(phone, message);

  return <main className="min-h-screen bg-background pb-36 print:pb-0">
    <header className="sticky top-0 z-10 border-b border-border bg-surface px-5 py-4 print:static print:bg-background print:text-foreground">
      <div className="mx-auto flex max-w-2xl items-center gap-3">
        <Button variant="ghost" size="icon" className="shrink-0 text-surface-foreground hover:bg-surface-foreground/10 hover:text-surface-foreground print:hidden" title={inReview ? "Voltar ao orçamento" : "Voltar à entrada"} aria-label={inReview ? "Voltar ao orçamento" : "Voltar à entrada"} asChild={!inReview} onClick={inReview ? () => { setReview(false); setBudget(b => ({ ...b, status: "draft" })); } : undefined}>
          {inReview ? <ArrowLeft /> : <Link to="/"><ArrowLeft /></Link>}
        </Button>
        <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase text-primary">Oficina Mestre <span className="ml-2 text-surface-foreground/60 print:text-muted-foreground">{entry.number}</span></p><h1 className="font-display text-2xl font-bold text-surface-foreground print:text-foreground">{inReview ? "Orçamento do cliente" : "Diagnóstico e orçamento"}</h1></div>
        <Wrench className="hidden size-6 text-primary sm:block" />
      </div>
    </header>

    <div className="mx-auto max-w-2xl px-5">
      <section className="border-b border-border py-5">
        <div className="flex flex-wrap items-center gap-3"><span className="plate text-xl">{entry.plate}</span><div className="min-w-0"><p className="break-words font-semibold">{entry.vehicle || "Veículo"}</p><p className="break-words text-sm text-muted-foreground">{entry.client}</p></div></div>
        {!inReview && <div className="mt-4 text-sm"><span className="text-muted-foreground">Relato do cliente</span><p className="mt-1 whitespace-pre-wrap break-words">{[entry.complaints.join(" · "), entry.notes].filter(Boolean).join("\n")}</p></div>}
      </section>

      {inReview ? <div className="space-y-7 py-6">
        <div role="status" className={`flex items-center gap-2 border-l-4 px-3 py-2 text-sm font-semibold ${budget.status === "approved" ? "border-success bg-success/10 text-success" : "border-primary bg-primary/10 text-foreground"}`}>
          {budget.status === "approved" ? <CheckCheck className="size-5 shrink-0" /> : <Clock3 className="size-5 shrink-0" />}
          {budget.status === "draft" ? "Aguardando apresentação ao cliente" : budget.status === "waiting" ? "Aguardando aprovação do cliente" : "Aprovado pelo cliente · reparo autorizado"}
        </div>
        <section><h2 className="font-display text-xl font-bold">Diagnóstico</h2><p className="mt-2 whitespace-pre-wrap break-words">{budget.diagnosis}</p></section>
        {budget.parts.length > 0 && <Summary title="Peças" items={budget.parts} total={partsTotal} />}
        {budget.labor.length > 0 && <Summary title="Mão de obra" items={budget.labor} total={laborTotal} />}
        <div className="flex items-center justify-between gap-3 border-y-2 border-foreground py-4"><span className="font-display text-2xl font-bold">Total do orçamento</span><strong className="whitespace-nowrap font-display text-3xl">{currency(total)}</strong></div>
        {budget.notes.trim() && <section><h2 className="font-display text-xl font-bold">Observações</h2><p className="mt-2 whitespace-pre-wrap break-words">{budget.notes}</p></section>}
        {budget.status !== "approved" && <p className="text-sm text-muted-foreground">O serviço só será iniciado após a aprovação deste orçamento.</p>}
        <section className="space-y-3 border-t border-border pt-5 print:hidden">
          <label className="block text-sm font-medium" htmlFor="whatsapp">WhatsApp do cliente</label>
          <input id="whatsapp" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="DDD + número" className="field" />
          {phone.trim() && !whatsapp && <p className="text-sm text-destructive">Confira o DDD e o número do cliente.</p>}
          <div className="flex flex-wrap gap-2">
            <Button asChild={Boolean(whatsapp)} disabled={!whatsapp} className="h-12 flex-1 bg-success text-success-foreground hover:bg-success/90">
              {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle /> WhatsApp</a> : <span className="flex items-center gap-2"><MessageCircle className="size-4" /> WhatsApp</span>}
            </Button>
            <Button variant="outline" className="h-12" onClick={() => window.print()} title="Imprimir orçamento"><Printer /> Imprimir</Button>
          </div>
        </section>
      </div> : <form id="budget-form" className="space-y-8 py-6" onSubmit={e => { e.preventDefault(); if (ready) { setReview(true); window.scrollTo({ top: 0 }); } }}>
        <Step n={1} title="O que precisa de reparo?">
          <textarea id="diagnosis" aria-label="Diagnóstico e defeitos" value={budget.diagnosis} onChange={e => setBudget(b => ({ ...b, diagnosis: e.target.value }))} placeholder="Defeitos encontrados no veículo" rows={3} className="field" />
          <div className="mt-3 flex flex-wrap gap-2">{DEFECTS.map(d => <Button key={d} type="button" variant="outline" className="h-auto rounded-full px-3 py-2 text-sm" disabled={budget.diagnosis.split("\n").includes(d)} onClick={() => addDefect(d)}><Plus />{d}</Button>)}</div>
        </Step>
        <Step n={2} title="Peças">
          <div className="space-y-3">{budget.parts.map((item, index) => <ItemEditor key={item.id} item={item} index={index} kind="parts" update={(key, value) => patchItem("parts", item.id, key, value)} remove={() => removeItem("parts", item.id)} />)}</div>
          <Button type="button" variant="outline" className="mt-3 h-12 w-full border-dashed" onClick={() => addItem("parts")}><Plus /> Adicionar peça</Button>
          {budget.parts.length > 0 && <Subtotal label="Total de peças" amount={partsTotal} />}
        </Step>
        <Step n={3} title="Mão de obra">
          <div className="space-y-3">{budget.labor.map((item, index) => <ItemEditor key={item.id} item={item} index={index} kind="labor" update={(key, value) => patchItem("labor", item.id, key, value)} remove={() => removeItem("labor", item.id)} />)}</div>
          <Button type="button" variant="outline" className="mt-3 h-12 w-full border-dashed" onClick={() => addItem("labor")}><Plus /> Adicionar serviço</Button>
          {budget.labor.length > 0 && <Subtotal label="Total de mão de obra" amount={laborTotal} />}
        </Step>
        <section><label htmlFor="budget-notes" className="mb-3 block font-display text-lg font-bold">Observações <span className="ml-2 font-sans text-xs font-normal text-muted-foreground">opcional</span></label><textarea id="budget-notes" value={budget.notes} onChange={e => setBudget(b => ({ ...b, notes: e.target.value }))} placeholder="Prazo, condições de pagamento ou observações" rows={2} className="field" /></section>
      </form>}
    </div>

    <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-5 py-4 backdrop-blur print:hidden"><div className="mx-auto max-w-2xl">
      {!inReview ? <><div className="mb-3 flex items-center justify-between gap-3"><span className="text-sm text-muted-foreground">Total do orçamento</span><strong className="font-display text-2xl">{currency(total)}</strong></div><Button type="submit" form="budget-form" disabled={!ready} className="h-14 w-full gap-2 whitespace-normal font-display text-xl font-bold uppercase">{ready ? <>Conferir orçamento <ArrowRight /></> : !budget.diagnosis.trim() ? "Informe o diagnóstico" : "Preencha peças ou serviços"}</Button></> : <div className="flex gap-3">
        <Button variant="outline" className="h-14 shrink-0" title="Editar orçamento" aria-label="Editar orçamento" onClick={() => { setReview(false); setBudget(b => ({ ...b, status: "draft" })); }}><Pencil /></Button>
        <Button className={`h-14 min-w-0 flex-1 whitespace-normal font-display text-lg font-bold ${budget.status === "approved" ? "bg-success text-success-foreground" : ""}`} disabled={budget.status === "approved"} onClick={() => budget.status === "draft" ? setPresentDialog(true) : setApprovalDialog(true)}>
          {budget.status === "draft" ? <><Check /> Já apresentei ao cliente</> : budget.status === "waiting" ? <><CheckCheck /> Registrar aprovação</> : <><CheckCheck /> Serviço autorizado</>}
        </Button>
      </div>}
    </div></footer>

    <Dialog open={presentDialog} onOpenChange={setPresentDialog}><DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg"><DialogHeader><DialogTitle>Orçamento apresentado?</DialogTitle><DialogDescription>Confirme que mostrou ou enviou o orçamento de {currency(total)} para {entry.client}. A execução continuará aguardando a aprovação.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setPresentDialog(false)}>Ainda não</Button><Button onClick={() => { setBudget(b => ({ ...b, status: "waiting" })); setPresentDialog(false); }}>Sim, apresentei</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={approvalDialog} onOpenChange={setApprovalDialog}><DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg"><DialogHeader><DialogTitle>O cliente aprovou o reparo?</DialogTitle><DialogDescription>{entry.client} autorizou o orçamento de {currency(total)} para o veículo {entry.plate}? Confirme apenas após receber a autorização do cliente.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setApprovalDialog(false)}>Ainda aguardando</Button><Button onClick={() => { setBudget(b => ({ ...b, status: approveStatus(b.status, true) })); setApprovalDialog(false); }}>Confirmar aprovação</Button></DialogFooter></DialogContent></Dialog>
  </main>;
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return <section><h2 className="mb-3 flex items-center gap-3 font-display text-lg font-bold"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm text-primary-foreground">{n}</span>{title}</h2>{children}</section>;
}

function Subtotal({ label, amount }: { label: string; amount: number }) {
  return <div className="mt-3 flex justify-between gap-3 text-sm"><span className="text-muted-foreground">{label}</span><strong>{currency(amount)}</strong></div>;
}

function ItemEditor({ item, index, kind, update, remove }: { item: BudgetItem; index: number; kind: "parts" | "labor"; update: (key: keyof BudgetItem, value: string) => void; remove: () => void }) {
  const piece = kind === "parts";
  const name = piece ? "Peça" : "Serviço";
  return <div className="rounded-lg border border-border bg-card p-3">
    <div className="mb-3 flex items-end gap-2"><div className="min-w-0 flex-1"><label htmlFor={`${item.id}-description`} className="mb-1 block text-xs font-medium text-muted-foreground">{name} {index + 1}</label><input id={`${item.id}-description`} value={item.description} onChange={e => update("description", e.target.value)} placeholder={piece ? "Nome da peça" : "Reparo / serviço"} className="field text-base" /></div><Button type="button" variant="ghost" size="icon" className="mb-2 text-muted-foreground hover:text-destructive" title={`Remover ${name.toLowerCase()} ${index + 1}`} aria-label={`Remover ${name.toLowerCase()} ${index + 1}`} onClick={remove}><Trash2 /></Button></div>
    <div className={piece ? "grid grid-cols-[5rem_minmax(0,1fr)] items-end gap-2 sm:grid-cols-[5rem_minmax(0,1fr)_minmax(5rem,auto)]" : "grid grid-cols-[minmax(0,1fr)_minmax(5rem,auto)] items-end gap-3"}>
      {piece && <div><label htmlFor={`${item.id}-qty`} className="mb-1 block text-xs text-muted-foreground">Qtd.</label><input id={`${item.id}-qty`} aria-label={`Quantidade da peça ${index + 1}`} type="number" min="0.01" step="0.01" value={item.quantity} onChange={e => update("quantity", e.target.value)} className="field px-2 text-base" /></div>}
      <div><label htmlFor={`${item.id}-price`} className="mb-1 block text-xs text-muted-foreground">{piece ? "Valor unit. (R$)" : "Valor (R$)"}</label><input id={`${item.id}-price`} aria-label={`${piece ? "Valor unitário da peça" : "Valor do serviço"} ${index + 1}`} inputMode="decimal" value={item.price} onChange={e => update("price", e.target.value.replace(/[^\d.,]/g, ""))} placeholder="0,00" className="field px-2 text-base" /></div>
      <div className={piece ? "col-span-2 flex justify-between gap-2 pt-1 text-right sm:col-span-1 sm:block sm:pb-4 sm:pt-0" : "pb-4 text-right"}><p className="mb-1 text-xs text-muted-foreground">Total</p><strong className="whitespace-nowrap text-sm">{currency(itemTotal(item))}</strong></div>
    </div>
  </div>;
}

function Summary({ title, items, total }: { title: string; items: BudgetItem[]; total: number }) {
  return <section><h2 className="mb-2 font-display text-xl font-bold">{title}</h2><div className="divide-y divide-border">{items.map(item => <div key={item.id} className="flex items-start justify-between gap-4 py-3"><div className="min-w-0"><p className="break-words font-medium">{item.description}</p>{title === "Peças" && <p className="mt-1 text-sm text-muted-foreground">{item.quantity} × {currency(itemTotal({ ...item, quantity: "1" }))}</p>}</div><strong className="shrink-0 text-sm">{currency(itemTotal(item))}</strong></div>)}</div><Subtotal label={`Subtotal de ${title.toLowerCase()}`} amount={total} /></section>;
}
