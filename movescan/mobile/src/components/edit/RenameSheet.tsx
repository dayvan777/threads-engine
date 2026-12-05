import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { Sheet } from "~/components/Sheet";
import { TextField } from "~/components/TextField";
import { space } from "~/theme";
import { SheetHeader } from "./SheetHeader";

/** Rename one item; an empty name shows the error instead of saving. */
export function RenameSheet({ t, name: initial, onRename, onClose }: {
  t: Dict; name: string; onRename: (name: string) => void; onClose: () => void;
}) {
  const [name, setName] = useState(initial);
  const [touched, setTouched] = useState(false);
  const empty = !name.trim();
  const apply = () => {
    setTouched(true);
    if (empty) return;
    onRename(name);
    onClose();
  };
  return (
    <Sheet onDismiss={onClose} dismissLabel={t.editor.cancel}>
      <SheetHeader title={t.app.edit.renameTitle} action={t.editor.cancel} onAction={onClose} />
      <View style={styles.body}>
        <TextField
          label={t.editor.name}
          value={name}
          onChangeText={setName}
          onBlur={() => setTouched(true)}
          maxLength={60}
          autoFocus
          selectTextOnFocus
          returnKeyType="done"
          onSubmitEditing={apply}
          error={touched && empty && t.errors.required}
        />
        <Button label={t.app.edit.apply} onPress={apply} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ body: { gap: space.xs } });
