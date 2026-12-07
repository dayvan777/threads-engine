import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalcPage, calcMetadata } from "@/components/calc/CalcPage";
import { CostCalculator } from "@/components/calc/CostCalculator";

/** German only: the page answers a German search query. Static; the calculator runs in the browser. */
export async function generateMetadata({ params }: PageProps<"/[locale]/umzugskosten-rechner">): Promise<Metadata> {
  return (await params).locale === "de" ? calcMetadata("umzugskosten-rechner") : {};
}

export default async function Page({ params }: PageProps<"/[locale]/umzugskosten-rechner">) {
  if ((await params).locale !== "de") notFound();
  return (
    <CalcPage slug="umzugskosten-rechner">
      <CostCalculator />
    </CalcPage>
  );
}
