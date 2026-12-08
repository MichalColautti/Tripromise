import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import BrandHeader from "../components/BrandHeader";
import InvitationsBanner from "../components/InvitationsBanner";
import PrimaryButton from "../components/PrimaryButton";
import TripCard from "../components/TripCard";
import { colors, fonts, spacing } from "../constants/theme";
import useInvitations from "../hooks/useInvitations";
import { useTrips } from "../hooks/useTrips";

export default function TripsScreen({ navigation }) {
  const allTrips = useTrips();
  const { invitations, count } = useInvitations();

  const trips = allTrips.filter((trip) => trip.status === "active");
  const completedTrips = allTrips.filter((trip) => trip.status === "completed");
  const openTrip = (tripId) => navigation.navigate("TripDetails", { tripId });

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <BrandHeader />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headingRow}>
          <Text style={styles.heading}>Your trips</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <PrimaryButton
              title="Past trips"
              onPress={() =>
                navigation.navigate("PastTrips", { trips: completedTrips })
              }
              style={[styles.newButton, { backgroundColor: "white" }]}
            />
            {trips.length ? (
              <PrimaryButton
                title="New trip"
                onPress={() => navigation.navigate("Create")}
                style={styles.newButton}
              />
            ) : null}
          </View>
        </View>

        {count > 0 ? (
          <InvitationsBanner
            invitations={invitations}
            onPress={() => navigation.navigate("Notifications")}
          />
        ) : null}

        {trips.length ? (
          <View style={styles.list}>
            {trips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                onPress={() => openTrip(trip.id)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="map-outline" size={32} color={colors.link} />
            </View>
            <Text style={styles.emptyTitle}>No trips yet</Text>
            <Text style={styles.emptyText}>
              Start planning with friends. Pick who&apos;s going, then decide
              where and when together.
            </Text>
            <PrimaryButton
              title="Plan a trip"
              onPress={() => navigation.navigate("Create")}
              style={styles.emptyButton}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: spacing.xl,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  heading: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  newButton: {
    height: 40,
    paddingHorizontal: 16,
  },
  list: {
    gap: 12,
  },
  empty: {
    marginTop: 48,
    alignItems: "center",
    paddingHorizontal: 12,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D9EEE8",
  },
  emptyTitle: {
    marginTop: spacing.md,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 20,
  },
  emptyText: {
    marginTop: spacing.sm,
    textAlign: "center",
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  emptyButton: {
    alignSelf: "stretch",
    marginTop: spacing.lg,
  },
});
