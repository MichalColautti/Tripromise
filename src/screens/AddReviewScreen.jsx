import ScreenHeader from "../components/ScreenHeader";
import { ScrollView, Text, TextInput, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts, spacing } from "../constants/theme";
import { useEffect, useState } from "react";
import Card from "../components/Card";
import PrimaryButton from "../components/PrimaryButton";
import { createReview, updateReview } from "../services/reviewsService";
export default function AddReviewScreen({ navigation, route }) {
  const userId = route.params.userId;
  const userName = route.params.userName || "Traveler";
  const tripDestination = route.params.tripDestination || "Unknown destination";
  const tripName = route.params.tripName || "Trip";
  const memberId = route.params.memberId;
  const tripId = route.params.tripId;
  const [review, setReview] = useState("");

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <ScreenHeader title="Add review" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Share your experience</Text>
        <Text style={styles.subtitle}>
          Leave a review for someone you travelled with.
        </Text>

        <View style={styles.infoCard}>
          <Text style={styles.label}>REVIEWING</Text>
          <Text style={styles.name}>{userName}</Text>

          <View style={styles.divider} />

          <Text style={styles.label}>TRIP</Text>
          <Text style={styles.tripName}>{tripName}</Text>
          <Text style={styles.destination}>{tripDestination}</Text>
        </View>
        <Card>
          <TextInput
            style={styles.reviewInput}
            value={review}
            onChangeText={setReview}
            placeholder="Tell us something about your experience..."
            multiline
            textAlignVertical="top"
          />
        </Card>
        <PrimaryButton
          title="Submit review"
          onPress={async () => {
            await createReview(userId, review, 5, memberId, tripId);
            () => navigation.navigate(navigation.goBack());
          }}
          style={[styles.newButton]}
        />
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  heading: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  infoCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: 16,
  },
  label: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
    marginTop: spacing.xs,
  },
  tripName: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.text,
    marginTop: spacing.xs,
  },
  destination: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  reviewInput: {
    minHeight: 120,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
  },
  newButton: {
    height: 40,
    paddingHorizontal: 16,
  },
});
