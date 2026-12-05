import { useRouter } from "expo-router";
import { useMemo } from "react";
import { ResultView } from "~/components/result/ResultView";
import { exampleResult } from "~/lib/example";
import { useScan } from "~/scan/ScanProvider";

/**
 * "Beispiel ansehen": the result screen on the sample flat, computed on the phone. It never calls the API and
 * has no edit, share or waitlist; its button leads back to filming.
 */
export default function ExampleScreen() {
  const router = useRouter();
  const { t, locale } = useScan();
  const { items, totals, priceGuide } = useMemo(() => exampleResult(locale), [locale]);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <ResultView
      items={items}
      totals={totals}
      priceGuide={priceGuide}
      frames={[]}
      frameCount={0}
      t={t}
      locale={locale}
      actions={{
        mode: "example",
        onClose: back,
        onCta: () => router.dismissTo({ pathname: "/", params: { start: "1" } }),
      }}
    />
  );
}
