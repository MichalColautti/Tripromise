import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import BottomSheet from "../../components/BottomSheet";
import OptionListEditor from "../../components/OptionListEditor";
import PrimaryButton from "../../components/PrimaryButton";
import SectionLabel from "../../components/SectionLabel";
import TextField from "../../components/TextField";
import { colors, fonts, spacing } from "../../constants/theme";
import { cleanOptions } from "../createTrip/tripDraft";

export default function NewPollSheet({ visible, onClose, onSubmit }) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setQuestion("");
      setOptions(["", ""]);
      setAllowMultiple(false);
      setErrors({});
    }
  }, [visible]);

  const submit = async () => {
    const cleaned = cleanOptions(options);
    const nextErrors = {
      question: question.trim() ? null : "Enter a question.",
      options: cleaned.length >= 2 ? null : "Add at least two different options.",
    };
    setErrors(nextErrors);
    if (nextErrors.question || nextErrors.options) {
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ question, options: cleaned, allowMultiple });
      onClose();
    } catch {
      setErrors({ options: "We couldn't create the vote. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet visible={visible} title="New vote" onClose={onClose}>
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        <TextField
          label="Question"
          value={question}
          onChangeText={setQuestion}
          error={errors.question}
          placeholder="Where should we stay?"
          maxLength={80}
        />
        <SectionLabel>Options</SectionLabel>
        <OptionListEditor
          options={options}
          onChange={setOptions}
          placeholder="Option"
          error={errors.options}
        />
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Allow picking more than one</Text>
          <Switch
            value={allowMultiple}
            onValueChange={setAllowMultiple}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#FFFFFF"
          />
        </View>
      </ScrollView>
      <PrimaryButton title="Start vote" onPress={submit} loading={saving} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 420,
    marginBottom: spacing.md,
  },
  switchRow: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  switchLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
});
