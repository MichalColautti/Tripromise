import { useEffect, useState } from "react";
import { StyleSheet, Text, View, Pressable, Image } from "react-native";

import { colors, fonts } from "../constants/theme";
import { getInitials } from "../utils/text";

export default function Avatar({
  name,
  photoURL,
  size = 40,
  muted = false,
  style,
  onPress,
}) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [photoURL]);

  const showImage = photoURL && !imageError;

  const avatar = (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
        muted && styles.muted,
        style,
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri: photoURL }}
          style={styles.image}
          onError={() => setImageError(true)}
        />
      ) : (
        <Text
          style={[
            styles.initials,
            { fontSize: size * 0.36 },
            muted && styles.mutedText,
          ]}
        >
          {getInitials(name) || "?"}
        </Text>
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`View ${name || "user"}'s profile`}
        style={({ pressed }) => pressed && { opacity: 0.7 }}
      >
        {avatar}
      </Pressable>
    );
  }

  return avatar;
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D9EEE8",
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  muted: {
    backgroundColor: "#E8ECEA",
  },
  initials: {
    color: colors.link,
    fontFamily: fonts.semiBold,
  },
  mutedText: {
    color: colors.textMuted,
  },
});
