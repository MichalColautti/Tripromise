import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader from "../components/ScreenHeader";
import TripInvitationCard from "../components/TripInvitationCard";
import { colors, fonts } from "../constants/theme";
import useAuth from "../hooks/useAuth";
import useInvitations from "../hooks/useInvitations";
import { acceptInvitation, declineInvitation } from "../services/tripService";

export default function NotificationsScreen({ navigation }) {
  const { user } = useAuth();
  const { invitations, error: loadError } = useInvitations();
  const [respondingIds, setRespondingIds] = useState([]);
  const [actionError, setActionError] = useState(null);

  const setBusy = (tripId, busy) =>
    setRespondingIds((ids) =>
      busy ? [...ids, tripId] : ids.filter((id) => id !== tripId),
    );

  const handleAccept = async (trip) => {
    setActionError(null);
    setBusy(trip.id, true);
    try {
      await acceptInvitation(trip.id, user.id);
      navigation.replace("TripDetails", { tripId: trip.id });
    } catch (error) {
      console.error("Failed to accept invitation:", error);
      setActionError("Could not accept the invitation. Please try again.");
      setBusy(trip.id, false);
    }
  };

  const runDecline = async (trip) => {
    setActionError(null);
    setBusy(trip.id, true);
    try {
      await declineInvitation(trip.id, user.id);
    } catch (error) {
      console.error("Failed to decline invitation:", error);
      setActionError("Could not decline the invitation. Please try again.");
    } finally {
      setBusy(trip.id, false);
    }
  };

  const handleDecline = (trip) => {
    if (Platform.OS === "web") {
      if (globalThis.confirm?.(`Decline the invitation to "${trip.name}"?`)) {
        runDecline(trip);
      }
      return;
    }
    Alert.alert("Decline invitation?", `You won't join "${trip.name}".`, [
      { text: "Cancel", style: "cancel" },
      { text: "Decline", style: "destructive", onPress: () => runDecline(trip) },
    ]);
  };

  const errorMessage = actionError ?? loadError;

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Notifications" onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {invitations.length ? (
          <View style={styles.list}>
            {invitations.map((trip) => (
              <TripInvitationCard
                key={trip.id}
                trip={trip}
                isBusy={respondingIds.includes(trip.id)}
                onOpen={() =>
                  navigation.navigate("TripDetails", { tripId: trip.id })
                }
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            ))}
          </View>
        ) : (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="notifications-outline"
                size={24}
                color={colors.link}
              />
            </View>
            <Text style={styles.emptyTitle}>You're all caught up.</Text>
          </View>
        )}
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 32,
  },
  list: {
    gap: 14,
  },
  empty: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    marginBottom: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 26,
    backgroundColor: "#D9EEE8",
  },
  emptyTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  error: {
    marginTop: 14,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
});
