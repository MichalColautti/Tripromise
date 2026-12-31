import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import Card from "../components/Card";
import useAuth from "../hooks/useAuth";
import {
  subscribeToUserData,
  subscribeToUserReviews,
} from "../services/userService";
import BrandHeader from "../components/BrandHeader";
import ScreenHeader from "../components/ScreenHeader";
import { colors, fonts, spacing } from "../constants/theme";
import Avatar from "../components/Avatar";

function RatingStars({ rating }) {
  return (
    <View style={styles.stars}>
      {Array.from({ length: 5 }, (_, index) => (
        <Ionicons
          key={index}
          name={index < Math.round(rating) ? "star" : "star-outline"}
          size={14}
          color="#E5A000"
        />
      ))}
    </View>
  );
}

function formatReviewDate(timestamp) {
  if (!timestamp) return "";

  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function ProfileScreen({ navigation, route }) {
  const { user } = useAuth();

  const profileUserId = route?.params?.userId || user?.id;

  const isOwnProfile = profileUserId === user?.id;
  const showBackButton =
    route?.params?.showBackButton === true || !isOwnProfile;
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  useEffect(() => {
    if (!profileUserId) {
      setProfile(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = subscribeToUserData(
      profileUserId,
      (userData) => {
        setProfile(userData);
        setLoading(false);
      },
      (error) => {
        console.error("Failed to load profile:", error);
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [profileUserId]);

  useEffect(() => {
    if (!profileUserId) {
      setReviews([]);
      setReviewsLoading(false);
      return;
    }

    setReviewsLoading(true);

    const unsubscribe = subscribeToUserReviews(
      profileUserId,
      (userReviews) => {
        setReviews(userReviews);
        setReviewsLoading(false);
      },
      (error) => {
        console.error("Failed to listen to reviews:", error);
        setReviewsLoading(false);
      },
    );

    return unsubscribe;
  }, [profileUserId]);

  const reviewsCount = reviews.length;

  const validRatings = reviews
    .map((review) => Number(review.rating))
    .filter((rating) => Number.isFinite(rating) && rating >= 1 && rating <= 5);

  const averageRating =
    validRatings.length > 0
      ? validRatings.reduce((sum, rating) => sum + rating, 0) /
        validRatings.length
      : 0;

  const name = profile?.name || (isOwnProfile ? user?.name : null) || "User";
  const location = [profile?.location?.city, profile?.location?.country]
    .filter(Boolean)
    .join(", ");
  const bio = profile?.bio || "";
  const photoURL = profile?.photoURL || null;

  const countriesCount = Array.isArray(profile?.countries)
    ? profile.countries.length
    : 0;

  const tripsCount = profile?.tripsCount ?? 0;

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        {isOwnProfile && <BrandHeader />}
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <ScreenHeader
          title="Traveler profile"
          onBack={() => navigation.goBack()}
        />

        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.loadingContainer}>
            <Ionicons
              name="person-circle-outline"
              size={55}
              color={colors.textMuted}
            />
            <Text style={styles.emptyText}>Profile not found.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {showBackButton ? (
        <ScreenHeader
          title={isOwnProfile ? "My Profile" : "Traveler profile"}
          onBack={() => navigation.goBack()}
        />
      ) : (
        <BrandHeader />
      )}

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {isOwnProfile && !showBackButton ? (
          <Text style={styles.pageTitle}>My Profile</Text>
        ) : null}

        <View style={styles.profileHeader}>
          <Avatar name={name} photoURL={photoURL} size={105} />

          <View style={styles.userInfo}>
            <Text style={styles.name}>{name}</Text>

            {location ? (
              <View style={styles.location}>
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={colors.textMuted}
                />
                <Text style={styles.locationText}>{location}</Text>
              </View>
            ) : null}
            {isOwnProfile && (
              <TouchableOpacity
                style={styles.editButton}
                onPress={() =>
                  navigation.navigate("EditProfile", {
                    name,
                    photoURL,
                    city: profile?.location?.city || "",
                    country: profile?.location?.country || "",
                    bio,
                  })
                }
              >
                <Ionicons
                  name="create-outline"
                  size={16}
                  color={colors.primary}
                />
                <Text style={styles.editButtonText}>Edit Profile</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Card style={styles.ratingCard}>
          <View style={styles.ratingLeft}>
            <Ionicons name="star" size={25} color="#E5A000" />

            <View>
              <Text style={styles.ratingValue}>
                {averageRating.toFixed(1)}
                <Text style={styles.ratingMax}> / 5.0</Text>
              </Text>
              <Text style={styles.ratingLabel}>Rating</Text>
            </View>
          </View>

          <View style={styles.ratingRight}>
            <Text style={styles.reviewsCount}>{reviewsCount}</Text>
            <Text style={styles.ratingLabel}>Reviews</Text>
          </View>
        </Card>

        <View style={styles.stats}>
          <Card style={styles.statCard}>
            <View style={styles.statTop}>
              <Ionicons name="globe-outline" size={25} color={colors.primary} />
              <Text style={styles.statValue}>{countriesCount}</Text>
            </View>
            <Text style={styles.statLabel}>Countries</Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={styles.statTop}>
              <Ionicons
                name="airplane-outline"
                size={25}
                color={colors.primary}
              />
              <Text style={styles.statValue}>{tripsCount}</Text>
            </View>
            <Text style={styles.statLabel}>Trips</Text>
          </Card>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About Me</Text>

          <Card>
            <Text style={styles.bio}>
              {bio || "This user hasn't added a bio yet."}
            </Text>
          </Card>
        </View>

        <View style={styles.section}>
          <View style={styles.reviewsHeader}>
            <Text style={styles.sectionTitle}>Reviews</Text>
            <Text style={styles.reviewsTotal}>{reviewsCount} reviews</Text>
          </View>

          {reviewsLoading ? (
            <ActivityIndicator
              size="small"
              color={colors.primary}
              style={styles.reviewsLoader}
            />
          ) : reviews.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>No reviews yet.</Text>
            </Card>
          ) : (
            reviews.map((review) => {
              const authorName = review.authorName || "Anonymous";
              const reviewRating = Number(review.rating) || 0;

              return (
                <Card key={review.id} style={styles.reviewCard}>
                  <View style={styles.reviewTop}>
                    <Avatar
                      name={authorName}
                      photoURL={review.authorPhotoURL}
                      size={42}
                      onPress={
                        review.authorId
                          ? () =>
                              navigation.navigate("UserProfile", {
                                userId: review.authorId,
                                showBackButton: true,
                              })
                          : undefined
                      }
                    />

                    <View style={styles.reviewAuthor}>
                      <Text style={styles.reviewName}>{authorName}</Text>
                      <Text style={styles.reviewDate}>
                        {formatReviewDate(review.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.reviewRating}>
                    <RatingStars rating={reviewRating} />
                    {review.tripName ? (
                      <Text style={styles.reviewTrip}>{review.tripName}</Text>
                    ) : null}
                  </View>

                  <Text style={styles.reviewComment}>{review.comment}</Text>
                </Card>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F5F4",
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F5F4",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: colors.textMuted,
    fontFamily: fonts.regular,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    textAlign: "center",
  },
  pageTitle: {
    fontSize: 24,
    fontFamily: fonts.bold,
    color: colors.text,
  },

  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    gap: 16,
  },

  userInfo: {
    flex: 1,
    justifyContent: "center",
  },
  name: {
    fontSize: 20,
    fontFamily: fonts.bold,
    color: "#222222",
    marginBottom: 7,
  },
  location: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  locationText: {
    fontSize: 13,
    color: colors.textMuted,
    fontFamily: fonts.regular,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 10,
    marginTop: 12,
  },
  editButtonText: {
    color: colors.primary,
    fontSize: 13,
    fontFamily: fonts.semiBold,
  },
  ratingCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    marginBottom: 16,
  },
  ratingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ratingValue: {
    fontSize: 21,
    fontFamily: fonts.bold,
    color: "#222222",
  },
  ratingMax: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.textMuted,
  },
  ratingLabel: {
    fontSize: 12,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    marginTop: 3,
  },
  ratingRight: {
    alignItems: "center",
    paddingLeft: 25,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  reviewsCount: {
    fontSize: 21,
    fontFamily: fonts.bold,
    color: "#222222",
  },
  stats: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
  },
  statTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statValue: {
    fontSize: 23,
    fontFamily: fonts.bold,
    color: "#222222",
  },
  statLabel: {
    fontSize: 13,
    fontFamily: fonts.medium,
    color: colors.textMuted,
    marginTop: 10,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 19,
    fontFamily: fonts.bold,
    color: "#222222",
    marginBottom: 12,
  },
  bio: {
    fontSize: 14,
    lineHeight: 22,
    color: "#555555",
    fontFamily: fonts.regular,
  },
  reviewsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reviewsTotal: {
    fontSize: 13,
    color: colors.textMuted,
    fontFamily: fonts.regular,
  },
  reviewsLoader: {
    marginVertical: 20,
  },
  reviewCard: {
    marginBottom: 12,
  },
  reviewTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  reviewAuthor: {
    flex: 1,
  },
  reviewName: {
    fontSize: 14,
    fontFamily: fonts.semiBold,
    color: "#222222",
  },
  reviewDate: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 3,
  },
  reviewRating: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    marginBottom: 10,
  },
  stars: {
    flexDirection: "row",
    gap: 2,
  },
  reviewTrip: {
    fontSize: 12,
    color: colors.textMuted,
    fontFamily: fonts.medium,
  },
  reviewComment: {
    fontSize: 13,
    lineHeight: 20,
    color: "#555555",
    fontFamily: fonts.regular,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
