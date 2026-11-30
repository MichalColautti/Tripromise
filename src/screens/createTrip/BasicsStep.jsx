import { StyleSheet } from "react-native";

import TextField from "../../components/TextField";
import { MAX_TRIP_NAME_LENGTH } from "./tripDraft";

export default function BasicsStep({ draft, updateDraft, errors }) {
  return (
    <>
      <TextField
        label="Trip name"
        value={draft.name}
        onChangeText={(name) => updateDraft({ name })}
        error={errors.name}
        placeholder="Summer in Lisbon"
        maxLength={MAX_TRIP_NAME_LENGTH}
        autoCapitalize="sentences"
        returnKeyType="next"
      />
      <TextField
        label="Description (optional)"
        value={draft.description}
        onChangeText={(description) => updateDraft({ description })}
        placeholder="What's the plan? Beaches, hiking, food..."
        multiline
        maxLength={300}
        textAlignVertical="top"
        inputStyle={styles.description}
      />
    </>
  );
}

const styles = StyleSheet.create({
  description: {
    height: 120,
    paddingTop: 16,
    paddingBottom: 16,
  },
});
