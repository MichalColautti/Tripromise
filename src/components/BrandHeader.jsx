import { View, Text, StyleSheet } from "react-native";
import { colors, fonts } from "../constants/theme";

export default function BrandHeader() {
  return (
    <View style={styles.container}>
      <Text style={styles.brand}>Tripromise</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    height: 42,
  },
  brand: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 24,
    letterSpacing: -0.4,
  },
});
