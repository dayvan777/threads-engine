import CircleAlert from "lucide-react-native/icons/circle-alert";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import type { Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { StatusScreen } from "~/components/progress/StatusScreen";
import { failureView } from "~/lib/failure";
import { colors } from "~/theme";

/** The web's Failed screen: what went wrong for this code, retry when it can help, else a new scan. */
export function FailedView({ t, code, onRetry, onNewScan }: { t: Dict; code: string; onRetry: () => void; onNewScan: () => void }) {
  const { text, canRetry } = failureView(code, t);
  return (
    <StatusScreen brand={t.brand} icon={CircleAlert} title={t.scan.failedTitle} body={text} bodyRole="alert">
      {canRetry ? (
        <>
          <Button label={t.scan.retry} onPress={onRetry} icon={<RotateCcw size={20} color={colors.black} strokeWidth={2} />} />
          <Button variant="outline" label={t.scan.newScan} onPress={onNewScan} />
        </>
      ) : (
        <Button label={t.scan.newScan} onPress={onNewScan} />
      )}
    </StatusScreen>
  );
}
