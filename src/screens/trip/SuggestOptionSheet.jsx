import { useEffect, useState } from "react";

import BottomSheet from "../../components/BottomSheet";
import DateRangeSheet from "../../components/DateRangeSheet";
import PrimaryButton from "../../components/PrimaryButton";
import TextField from "../../components/TextField";

export default function SuggestOptionSheet({ poll, onClose, onSubmit }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValue("");
    setError(null);
  }, [poll?.id]);

  const submit = async (optionValue) => {
    setSaving(true);
    try {
      await onSubmit(optionValue);
      onClose();
    } catch {
      setError("We couldn't add this option. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (poll?.type === "dates") {
    return (
      <DateRangeSheet
        visible
        title="Suggest dates"
        onClose={onClose}
        onConfirm={submit}
      />
    );
  }

  const handleText = () => {
    const label = value.trim();
    if (!label) {
      setError("Enter an option.");
      return;
    }
    const exists = poll.options.some(
      (option) => option.label?.toLowerCase() === label.toLowerCase(),
    );
    if (exists) {
      setError("This option is already on the list.");
      return;
    }
    submit(label);
  };

  return (
    <BottomSheet visible={Boolean(poll)} title="Suggest an option" onClose={onClose}>
      <TextField
        label={poll?.question}
        value={value}
        onChangeText={(text) => {
          setValue(text);
          setError(null);
        }}
        error={error}
        placeholder={poll?.type === "destination" ? "Porto, Portugal" : "Your idea"}
        maxLength={60}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={handleText}
      />
      <PrimaryButton title="Add option" onPress={handleText} loading={saving} />
    </BottomSheet>
  );
}
