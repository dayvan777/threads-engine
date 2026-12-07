import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalcPage, calcMetadata } from "@/components/calc/CalcPage";
import { VolumeCalculator } from "@/components/calc/VolumeCalculator";

/** German only: the page answers a German search query. Static; the calculator runs in the browser. */
export async function generateMetadata({ params }: PageProps<"/[locale]/umzug-kubikmeter-rechner">): Promise<Metadata> {
  return (await params).locale === "de" ? calcMetadata("umzug-kubikmeter-rechner") : {};
}

export default async function Page({ params }: PageProps<"/[locale]/umzug-kubikmeter-rechner">) {
  if ((await params).locale !== "de") notFound();
  return (
    <CalcPage slug="umzug-kubikmeter-rechner">
      <VolumeCalculator />
    </CalcPage>
  );
}
