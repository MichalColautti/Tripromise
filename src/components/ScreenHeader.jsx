import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";
import IconButton from "./IconButton";

export default function ScreenHeader({ title, onBack, backIcon = "chevron-back", right }) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <IconButton icon={backIcon} onPress={onBack} accessibilityLabel="Go back" />
      ) : null}
      <Text numberOfLines={1} style={styles.title}>
        {title}
      </Text>
      {right ?? null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 42,
    marginTop: 12,
    marginHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
  },
});
