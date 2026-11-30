import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

export default function TripCover({ cover, size = 56, style }) {
  return (
    <View
      style={[
        styles.cover,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          backgroundColor: cover.color,
        },
        style,
      ]}
    >
      <Ionicons name={cover.icon} size={Math.round(size * 0.48)} color="#FFFFFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    alignItems: "center",
    justifyContent: "center",
  },
});
