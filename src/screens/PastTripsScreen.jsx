import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import TripCard from "../components/TripCard";
import { colors, fonts, spacing } from "../constants/theme";
import { useCompletedTrips } from "../hooks/useTrips";
import ScreenHeader from "../components/ScreenHeader";

export default function PastTripsScreen({ navigation }) {
  const trips = useCompletedTrips();
  const openTrip = (tripId) => navigation.navigate("TripDetails", { tripId });

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScreenHeader title="Past trips" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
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
            <Text style={styles.emptyTitle}>No past trips</Text>
            <Text style={styles.emptyText}>
              Your completed trips will appear here.
            </Text>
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
});
