import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalcPage, calcMetadata } from "@/components/calc/CalcPage";
import { BoxCalculator } from "@/components/calc/BoxCalculator";

/** German only: the page answers a German search query. Static; the calculator runs in the browser. */
export async function generateMetadata({ params }: PageProps<"/[locale]/umzugskartons-berechnen">): Promise<Metadata> {
  return (await params).locale === "de" ? calcMetadata("umzugskartons-berechnen") : {};
}

export default async function Page({ params }: PageProps<"/[locale]/umzugskartons-berechnen">) {
  if ((await params).locale !== "de") notFound();
  return (
    <CalcPage slug="umzugskartons-berechnen">
      <BoxCalculator />
    </CalcPage>
  );
}
