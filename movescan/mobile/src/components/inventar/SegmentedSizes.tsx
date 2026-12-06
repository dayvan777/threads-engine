import { SIZES, type Size } from "~/lib/catalogue";
import { Segmented } from "~/ui/Segmented";

const KEYS = Object.keys(SIZES) as Size[];

/** S / M / L / XL for a custom item, as the system segmented control. */
export function SegmentedSizes({ value, label, onChange }: { value: Size; label: string; onChange: (s: Size) => void }) {
  return <Segmented options={KEYS.map((k) => ({ value: k, label: k }))} value={value} label={label} onChange={onChange} />;
}
