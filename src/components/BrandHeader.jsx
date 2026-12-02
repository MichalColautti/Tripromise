import { View, Text, StyleSheet } from "react-native";
import { colors, fonts } from "../constants/theme";
import AccountMenu from "./AccountMenu";

export default function BrandHeader({ showMenu = true }) {
  return (
    <View style={styles.container}>
      <Text style={styles.brand}>Tripromise</Text>
      {showMenu ? (
        <View style={styles.menu}>
          <AccountMenu />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    height: 48,
    position: "relative",
  },
  brand: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 24,
    letterSpacing: -0.4,
  },
  menu: {
    position: "absolute",
    right: 16,
  },
});
