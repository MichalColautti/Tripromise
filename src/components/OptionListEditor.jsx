import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { colors, fonts, radius } from "../constants/theme";
import TextLink from "./TextLink";

export const MAX_OPTIONS = 6;

export default function OptionListEditor({ options, onChange, placeholder, error }) {
  const updateOption = (index, value) => {
    onChange(options.map((option, optionIndex) => (optionIndex === index ? value : option)));
  };

  const removeOption = (index) => {
    onChange(options.filter((_, optionIndex) => optionIndex !== index));
  };

  return (
    <View>
      <View style={styles.list}>
        {options.map((option, index) => (
          <View key={index} style={styles.row}>
            <TextInput
              value={option}
              onChangeText={(value) => updateOption(index, value)}
              placeholder={`${placeholder} ${index + 1}`}
              placeholderTextColor={colors.textMuted}
              maxLength={60}
              style={styles.input}
            />
            {options.length > 2 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove option ${index + 1}`}
                onPress={() => removeOption(index)}
                hitSlop={8}
              >
                <Ionicons name="close-circle" size={22} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {options.length < MAX_OPTIONS ? (
        <TextLink
          title="+ Add option"
          onPress={() => onChange([...options, ""])}
          style={styles.add}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  error: {
    marginTop: 6,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  add: {
    alignSelf: "flex-start",
    marginTop: 12,
  },
});
