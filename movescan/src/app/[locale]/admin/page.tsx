import type { Metadata } from "next";
import { appDeps } from "@/server/deps";
import { adminStore, requireAdmin, sessionUserId } from "@/server/admin/auth";
import { pendingFirmsAsAdmin } from "@/server/admin/firms";
import { adminStatsForDays } from "@/server/admin/stats";
import { approveFirmAction } from "./actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const pct = (x: number) => `${Math.round(x * 100)} %`;
const money = (x: number, cur: string) => new Intl.NumberFormat("de-DE", { style: "currency", currency: cur }).format(x);

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-coal-800">
      <h2 className="border-b border-white/10 px-4 py-3 font-semibold">{caption}</h2>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-white/55">No data in this period yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="tabular w-full text-sm">
            <thead><tr className="text-left text-white/55">{head.map((h, i) => <th key={h} className={`px-4 py-2 font-medium ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((r) => (
                <tr key={String(r[0])}>{r.map((c, i) => <td key={i} className={`px-4 py-2 ${i ? "text-right" : ""}`}>{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default async function AdminPage({ params, searchParams }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  await requireAdmin(locale);
  const days = Math.min(365, Math.max(1, Number((await searchParams).days) || 30));
  const d = appDeps();
  const st = await adminStatsForDays(d.store, days, d.config.usdPerEur);
  const pending = await pendingFirmsAsAdmin(sessionUserId, { store: adminStore(), now: d.now });
  const totalUsd = st.spend.reduce((a, s) => a + s.usd, 0);
  const kpis: [string, string][] = [
    ["Scans", String(st.kpis.created)],
    ["Done", String(st.kpis.done)],
    ["Failed", String(st.kpis.failed)],
    ["Queued", String(st.kpis.queued)],
    ["Share rate", pct(st.kpis.shareRate)],
    ["DE scan → waitlist", pct(st.kpis.deScanToWaitlist)],
    ["Waitlist", String(st.kpis.waitlist)],
    ["Providers", String(st.kpis.providers)],
    ["AI spend", money(totalUsd, "USD")],
  ];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Movescan · Stage 1</h1>
        <nav className="flex gap-1 text-sm">
          {[7, 30, 90].map((n) => (
            <a key={n} href={`?days=${n}`} className={`rounded-lg px-3 py-2 ${n === days ? "bg-ink-900 text-white" : "hover:bg-white/15"}`}>{n} days</a>
          ))}
        </nav>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-white/10 bg-coal-800 p-4">
            <dt className="text-sm text-white/55">{k}</dt>
            <dd className="tabular mt-1 text-2xl font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <section className="mt-6 rounded-2xl border border-white/10 bg-coal-800" aria-labelledby="pending-firms">
        <h2 id="pending-firms" className="border-b border-white/10 px-4 py-3 font-semibold">Firms waiting for approval</h2>
        {pending.length === 0 ? (
          <p className="px-4 py-6 text-sm text-white/55">No firm is waiting.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {pending.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold">{f.name} <span className="font-normal text-white/55">· {f.legalName}</span></p>
                  <p className="tabular text-white/55">
                    {f.depotPlz} {f.city} · {f.serviceRadiusKm} km · {money(f.pricePerM3Eur, "EUR")}/m³ · min. {money(f.minimumPriceEur, "EUR")} · since {f.createdAt.slice(0, 10)}
                  </p>
                </div>
                <form action={approveFirmAction}>
                  <input type="hidden" name="firmId" value={f.id} />
                  <button type="submit" className="rounded-lg bg-white/10 px-3 py-2 font-medium hover:bg-white/15">Approve {f.name}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Table caption="AI spend by day" head={["Day", "USD", "EUR"]}
          rows={st.spend.map((s) => [s.day, money(s.usd, "USD"), money(s.eur, "EUR")])} />
        <Table caption="Waitlist by country" head={["Country", "Count"]}
          rows={st.waitlistByCountry.map((w) => [w.country, w.count])} />
        <Table caption="Demand by PLZ prefix (waitlist)" head={["PLZ", "Count"]}
          rows={st.demandByPlz.map((r) => [`${r.prefix}xxx`, r.count])} />
        <Table caption="Supply by PLZ prefix" head={["PLZ", "Helpers", "Drivers", "Companies"]}
          rows={st.supplyByPlz.map((r) => [`${r.prefix}xxx`, r.helper, r.driver, r.company])} />
      </div>
    </main>
  );
}
