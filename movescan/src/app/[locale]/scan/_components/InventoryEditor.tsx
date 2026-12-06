"use client";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { Button } from "@/components/Button";
import { clearUncertain, ITEM_CATEGORIES, ItemFieldsSchema, MAX_ITEMS, type Item } from "@/domain/inventory";
import { computeTotals } from "@/domain/totals";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { Shell } from "./Shell";

type Draft = Omit<Item, "qty" | "volumeM3" | "weightKg"> & { qty: string; volumeM3: string; weightKg: string };

const toDraft = (i: Item, locale: Locale): Draft => ({
  ...i,
  qty: String(i.qty),
  volumeM3: formatNumber(i.volumeM3, locale, 2).replace(/\s/g, ""),
  weightKg: formatNumber(i.weightKg, locale, 1).replace(/\s/g, ""),
});
const num = (s: string) => (s.trim() === "" ? NaN : Number(s.trim().replace(",", ".")));

function fromDraft(d: Draft) {
  return ItemFieldsSchema.safeParse({ ...d, qty: num(d.qty), volumeM3: num(d.volumeM3), weightKg: num(d.weightKg) });
}

const field = "min-h-11 w-full rounded-xl border bg-coal-700 px-3 text-base";

export function InventoryEditor({
  t, locale, initial, onCancel, onSave,
}: {
  t: Dict;
  locale: Locale;
  initial: Item[];
  onCancel?: () => void;
  onSave: (items: Item[]) => Promise<void>;
}) {
  const [drafts, setDrafts] = useState<Draft[]>(() => initial.map((i) => toDraft(i, locale)));
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [state, setState] = useState<"idle" | "saving" | "invalid" | "error">("idle");

  const parsed = useMemo(() => drafts.map((d) => ({ d, r: fromDraft(d) })), [drafts]);
  const valid = parsed.flatMap(({ d, r }) => (r.success ? [{ ...r.data, id: d.id }] : []));
  const totals = computeTotals(valid);

  const update = (id: string, patch: Partial<Draft>) => {
    setDrafts((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    if (state === "invalid" || state === "error") setState("idle");
  };
  const errorFor = (d: Draft, key: keyof Draft) => {
    const r = fromDraft(d);
    if (r.success) return false;
    const show = touched.has(`${d.id}.${key}`) || state === "invalid";
    return show && r.error.issues.some((i) => i.path[0] === key);
  };
  const blur = (id: string, key: string) => setTouched((s) => new Set(s).add(`${id}.${key}`));

  async function save() {
    if (parsed.some(({ r }) => !r.success)) {
      setState("invalid");
      return;
    }
    setState("saving");
    try {
      await onSave(valid.map(clearUncertain));
    } catch {
      setState("error");
    }
  }

  function add() {
    const id = crypto.randomUUID();
    setDrafts((ds) => [
      ...ds,
      { id, room: ds.at(-1)?.room ?? t.editor.newItemRoom, name: "", category: "furniture", qty: "1",
        volumeM3: locale === "de" ? "0,5" : "0.5", weightKg: "20", fragile: false, needsDisassembly: false },
    ]);
    requestAnimationFrame(() => document.getElementById(`name-${id}`)?.focus());
  }

  return (
    <Shell
      footer={
        <div>
          {(state === "invalid" || state === "error") && (
            <p role="alert" className="mb-2 text-sm text-danger">
              {state === "invalid" ? t.editor.invalid : t.editor.saveError}
            </p>
          )}
          <div className="flex gap-2">
            {onCancel && <Button variant="outline" onClick={onCancel}>{t.editor.cancel}</Button>}
            <Button className="flex-1" onClick={save} disabled={state === "saving"}>
              {state === "saving" ? t.editor.saving : t.editor.save}
            </Button>
          </div>
        </div>
      }
    >
      <div className="sticky top-0 z-10 -mx-4 border-b border-white/[0.07] bg-night/90 px-4 backdrop-blur-xl py-3 sm:-mx-6 sm:px-6">
        <h1 className="font-display font-semibold text-3xl">{t.editor.title}</h1>
        <p className="tabular mt-1 text-sm text-white/55" aria-live="polite" data-testid="live-totals">
          {formatNumber(totals.volumeM3, locale)} m³ · {totals.itemCount} {t.result.items} · {formatNumber(totals.weightKg, locale, 0)} kg
        </p>
      </div>

      {drafts.length === 0 && <p className="mt-8 text-white/55">{t.editor.empty}</p>}

      <ul className="mt-4 space-y-3">
        {drafts.map((d) => (
          <li key={d.id} className="rounded-[1.25rem] bg-coal-800 p-4">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <label htmlFor={`name-${d.id}`} className="text-xs font-medium text-white/55">{t.editor.name}</label>
                <input id={`name-${d.id}`} value={d.name} maxLength={60} placeholder={t.editor.newItemName}
                  onChange={(e) => update(d.id, { name: e.target.value })} onBlur={() => blur(d.id, "name")}
                  aria-invalid={errorFor(d, "name")}
                  className={clsx(field, "mt-1 font-medium", errorFor(d, "name") ? "border-danger" : "border-white/10")} />
              </div>
              <button type="button" className="mt-5 grid size-11 shrink-0 place-items-center rounded-xl text-white/55 hover:bg-white/5 hover:text-danger"
                aria-label={fmt(t.editor.removeConfirm, { name: d.name || t.editor.newItemName })}
                title={fmt(t.editor.removeConfirm, { name: d.name || t.editor.newItemName })}
                onClick={() => setDrafts((ds) => ds.filter((x) => x.id !== d.id))}>
                <Trash2 className="size-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`room-${d.id}`} className="text-xs font-medium text-white/55">{t.editor.room}</label>
                <input id={`room-${d.id}`} value={d.room} maxLength={40}
                  onChange={(e) => update(d.id, { room: e.target.value })} onBlur={() => blur(d.id, "room")}
                  aria-invalid={errorFor(d, "room")}
                  className={clsx(field, "mt-1", errorFor(d, "room") ? "border-danger" : "border-white/10")} />
              </div>
              <div>
                <label htmlFor={`cat-${d.id}`} className="text-xs font-medium text-white/55">{t.editor.category}</label>
                <select id={`cat-${d.id}`} value={d.category}
                  onChange={(e) => update(d.id, { category: e.target.value as Item["category"] })}
                  className={clsx(field, "mt-1 border-white/10")}>
                  {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{t.editor.categories[c]}</option>)}
                </select>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-[auto_1fr_1fr] gap-3">
              <div>
                <span id={`qty-l-${d.id}`} className="text-xs font-medium text-white/55">{t.editor.qty}</span>
                <div className="mt-1 flex items-center rounded-xl border border-white/10" role="group" aria-labelledby={`qty-l-${d.id}`}>
                  <button type="button" className="grid size-11 place-items-center" aria-label="−1"
                    onClick={() => update(d.id, { qty: String(Math.max(1, (parseInt(d.qty) || 1) - 1)) })}>
                    <Minus className="size-4" aria-hidden="true" />
                  </button>
                  <input value={d.qty} inputMode="numeric" aria-labelledby={`qty-l-${d.id}`} data-testid="qty"
                    onChange={(e) => update(d.id, { qty: e.target.value.replace(/\D/g, "") })} onBlur={() => blur(d.id, "qty")}
                    aria-invalid={errorFor(d, "qty")}
                    className={clsx("tabular h-11 w-10 bg-transparent text-center", errorFor(d, "qty") && "text-danger")} />
                  <button type="button" className="grid size-11 place-items-center" aria-label="+1"
                    onClick={() => update(d.id, { qty: String(Math.min(500, (parseInt(d.qty) || 0) + 1)) })}>
                    <Plus className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              {(["volumeM3", "weightKg"] as const).map((k) => (
                <div key={k}>
                  <label htmlFor={`${k}-${d.id}`} className="text-xs font-medium text-white/55">
                    {k === "volumeM3" ? t.editor.volume : t.editor.weight}
                  </label>
                  <input id={`${k}-${d.id}`} value={d[k]} inputMode="decimal"
                    onChange={(e) => update(d.id, { [k]: e.target.value })} onBlur={() => blur(d.id, k)}
                    aria-invalid={errorFor(d, k)}
                    className={clsx(field, "tabular mt-1", errorFor(d, k) ? "border-danger" : "border-white/10")} />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {drafts.length < MAX_ITEMS && (
        <Button variant="outline" className="mt-4 w-full" onClick={add}>
          <Plus className="size-5" aria-hidden="true" />
          {t.editor.add}
        </Button>
      )}
    </Shell>
  );
}
