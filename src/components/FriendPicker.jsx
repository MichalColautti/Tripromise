import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors, fonts } from "../constants/theme";
import Avatar from "./Avatar";

export default function FriendPicker({
  friends,
  loading,
  error,
  selectedIds,
  onToggle,
  lockedIds = [],
  emptyText = "You don't have any friends on Tripromise yet. You can invite people later.",
}) {
  const [search, setSearch] = useState("");

  const visibleFriends = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term
      ? friends.filter((friend) => friend.name.toLowerCase().includes(term))
      : friends;
  }, [friends, search]);

  if (loading) {
    return <ActivityIndicator color={colors.primary} style={styles.loader} />;
  }

  if (error) {
    return <Text style={styles.error}>{error}</Text>;
  }

  if (friends.length === 0) {
    return <Text style={styles.empty}>{emptyText}</Text>;
  }

  return (
    <View>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={20} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search friends"
          placeholderTextColor={colors.textMuted}
          autoCorrect={false}
          style={styles.searchInput}
        />
      </View>

      <View style={styles.list}>
        {visibleFriends.map((friend) => {
          const locked = lockedIds.includes(friend.id);
          const selected = locked || selectedIds.includes(friend.id);

          const location =
            [friend.location?.city, friend.location?.country]
              .filter(Boolean)
              .join(", ") || "Location not specified";

          return (
            <Pressable
              key={friend.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected, disabled: locked }}
              disabled={locked}
              onPress={() => onToggle(friend.id)}
              style={[
                styles.row,
                selected && styles.selectedRow,
                locked && styles.lockedRow,
              ]}
            >
              <Avatar name={friend.name} />
              <View style={styles.info}>
                <Text numberOfLines={1} style={styles.name}>
                  {friend.name}
                </Text>
                <Text numberOfLines={1} style={styles.detail}>
                  {locked ? "Already in this trip" : location}
                </Text>
              </View>
              <Ionicons
                name={selected ? "checkmark-circle" : "ellipse-outline"}
                size={26}
                color={selected ? colors.primary : colors.border}
              />
            </Pressable>
          );
        })}

        {visibleFriends.length === 0 ? (
          <Text style={styles.empty}>No friends match "{search.trim()}".</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: {
    marginTop: 32,
  },
  searchBox: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    paddingVertical: 0,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  list: {
    marginTop: 16,
    gap: 10,
  },
  row: {
    minHeight: 68,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: colors.surface,
  },
  selectedRow: {
    borderColor: colors.primary,
  },
  lockedRow: {
    opacity: 0.6,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  detail: {
    marginTop: 2,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  empty: {
    marginTop: 16,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    marginTop: 16,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
});
