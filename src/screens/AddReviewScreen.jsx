import ScreenHeader from "../components/ScreenHeader";
import {
  ScrollView,
  Text,
  TextInput,
  StyleSheet,
  View,
  ActivityIndicator,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts, spacing } from "../constants/theme";
import { useEffect, useState } from "react";
import Card from "../components/Card";
import PrimaryButton from "../components/PrimaryButton";
import {
  createReview,
  updateReview,
  checkIfExistReview,
} from "../services/reviewsService";
import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
export default function AddReviewScreen({ navigation, route }) {
  const userId = route.params.userId;
  const tripDestination = route.params.tripDestination || "Unknown destination";
  const tripName = route.params.tripName || "Trip";
  const memberId = route.params.memberId;
  const memberName = route.params.memberName;
  const tripId = route.params.tripId;
  const [review, setReview] = useState("");
  const [rating, setRating] = useState(5);
  const [loading, setLoading] = useState(true);
  const [existingReview, setExistingReview] = useState(false);
  const [editing, setEditing] = useState(false);
  const [reviewId, setReviewId] = useState("");
  useEffect(() => {
    async function loadReview() {
      try {
        const response = await checkIfExistReview(userId, memberId, tripId);

        if (response) {
          setReview(response.comment);
          setRating(response.rating);
          setExistingReview(true);
          setReviewId(response.id);
        }
      } catch (error) {
        console.error("Error loading review:", error);
      } finally {
        setLoading(false);
      }
    }

    loadReview();
  }, [userId, memberId, tripId]);

  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (existingReview) {
        await updateReview(reviewId, review, rating);
      } else {
        await createReview(userId, review, rating, memberId, tripId);
      }
      navigation.goBack();
    } catch (error) {
      console.error("Failed to save review:", error);
    } finally {
      setSaving(false);
    }
  };

  return loading ? (
    <ActivityIndicator
      size="large"
      color={colors.primary}
      style={{ flex: 1 }}
    />
  ) : (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <ScreenHeader title="Add review" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Share your experience</Text>
        <Text style={styles.subtitle}>
          Leave a review for someone you travelled with.
        </Text>

        <View style={styles.infoCard}>
          <Text style={styles.label}>REVIEWING</Text>
          <Text style={styles.name}>{memberName}</Text>

          <View style={styles.divider} />

          <Text style={styles.label}>TRIP</Text>
          <Text style={styles.tripName}>{tripName}</Text>
          <Text style={styles.destination}>{tripDestination}</Text>
        </View>
        <View style={styles.ratingContainer}>
          <Text style={styles.label}>YOUR RATING</Text>

          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable key={star} onPress={() => setRating(star)}>
                <Ionicons
                  name={star <= rating ? "star" : "star-outline"}
                  size={34}
                  color="#F5B942"
                />
              </Pressable>
            ))}
          </View>

          <Text style={styles.ratingText}>{rating}/5</Text>
        </View>
        <Text style={[styles.label, styles.reviewLabel]}>YOUR REVIEW</Text>
        <Card>
          <TextInput
            style={styles.reviewInput}
            value={review}
            onChangeText={setReview}
            placeholder="Tell us something about your experience..."
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
          />
        </Card>
        <PrimaryButton
          title={existingReview ? "Update review" : "Submit review"}
          onPress={handleSubmit}
          style={styles.newButton}
        />
      </ScrollView>
      <Modal
        visible={existingReview && !editing}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => navigation.goBack()}
      >
        <View style={styles.existingReviewOverlay}>
          <View style={styles.existingReviewBox}>
            <Ionicons
              name="checkmark-circle-outline"
              size={42}
              color={colors.primary}
            />

            <Text style={styles.existingReviewTitle}>
              Review already exists
            </Text>

            <Text style={styles.existingReviewText}>
              You have already reviewed this traveler for this trip. You can
              edit your existing review.
            </Text>

            <PrimaryButton
              title="Edit review"
              onPress={() => setEditing(true)}
            />
          </View>
        </View>
      </Modal>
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

  existingReviewContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  existingReviewTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.text,
    marginTop: spacing.md,
  },
  existingReviewText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  existingReviewOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },

  existingReviewBox: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: spacing.lg,
    alignItems: "center",
    elevation: 8,
  },
  ratingContainer: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.md,
  },
  stars: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ratingText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
    marginTop: spacing.md,
  },
  reviewLabel: {
    marginBottom: spacing.sm,
  },
  newButton: {
    height: 40,
    paddingHorizontal: 16,
    marginTop: spacing.lg,
  },
});
