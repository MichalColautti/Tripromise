import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import IconButton from "../../components/IconButton";
import PrimaryButton from "../../components/PrimaryButton";
import StepProgress from "../../components/StepProgress";
import { colors, fonts, spacing } from "../../constants/theme";
import useAuth from "../../hooks/useAuth";
import useFriends from "../../hooks/useFriends";
import { createTrip } from "../../services/tripService";
import BasicsStep from "./BasicsStep";
import CoverStep from "./CoverStep";
import FriendsStep from "./FriendsStep";
import PlanStep from "./PlanStep";
import ReviewStep from "./ReviewStep";
import { cleanOptions, createEmptyDraft, validateStep } from "./tripDraft";

const STEPS = [
  {
    key: "friends",
    title: "Who's going?",
    subtitle:
      "Pick friends to plan this trip with. They'll get an invite and join the group chat once they accept.",
    Component: FriendsStep,
  },
  {
    key: "basics",
    title: "Name your trip",
    subtitle: "Give it a name your friends will recognise.",
    Component: BasicsStep,
  },
  {
    key: "plan",
    title: "Where and when?",
    subtitle: "Set it now, leave it for later, or let the group vote.",
    Component: PlanStep,
  },
  {
    key: "cover",
    title: "Pick a cover",
    subtitle: "Choose a colour and an icon for your trip.",
    Component: CoverStep,
  },
  {
    key: "review",
    title: "Ready to go?",
    subtitle: "Check the details before creating your trip.",
    Component: ReviewStep,
  },
];

export default function CreateTripScreen({ navigation }) {
  const { user } = useAuth();
  const friendsState = useFriends();
  const scrollRef = useRef(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState(createEmptyDraft);
  const [errors, setErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);

  const step = STEPS[stepIndex];
  const StepComponent = step.Component;
  const isLastStep = stepIndex === STEPS.length - 1;
  const invitedFriends = friendsState.friends.filter((friend) =>
    draft.invitedIds.includes(friend.id),
  );

  useEffect(() => {
    navigation.setParams({ hideTabBar: true });
  }, [navigation]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [stepIndex]);

  const updateDraft = (change) => {
    setDraft((current) => ({ ...current, ...change }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(change).forEach((key) => delete next[key]);
      return next;
    });
  };

  const goBack = () => {
    setErrors({});
    if (stepIndex === 0) {
      navigation.navigate("Trips");
    } else {
      setStepIndex(stepIndex - 1);
    }
  };

  const handleCreate = async () => {
    setCreating(true);
    setCreateError(null);
    try {
      const trip = await createTrip(
        user,
        { ...draft, destinationOptions: cleanOptions(draft.destinationOptions) },
        invitedFriends,
      );
      setDraft(createEmptyDraft());
      setStepIndex(0);
      navigation.navigate("Trips");
      navigation.navigate("TripDetails", { tripId: trip.id });
    } catch (error) {
      console.warn("createTrip failed:", error?.code, error?.message);
      setCreateError(
        error?.code === "permission-denied"
          ? "No permission to save the trip. Check the Firestore rules."
          : "We couldn't create your trip. Please try again.",
      );
    } finally {
      setCreating(false);
    }
  };

  const goNext = () => {
    const stepErrors = validateStep(step.key, draft);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) {
      return;
    }
    if (isLastStep) {
      handleCreate();
    } else {
      setStepIndex(stepIndex + 1);
    }
  };

  const nextTitle = isLastStep
    ? "Create trip"
    : step.key === "friends"
      ? draft.invitedIds.length
        ? `Continue with ${draft.invitedIds.length} ${draft.invitedIds.length === 1 ? "friend" : "friends"}`
        : "Continue solo"
      : "Continue";

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.topBar}>
          <IconButton
            icon={stepIndex === 0 ? "close" : "chevron-back"}
            onPress={goBack}
            accessibilityLabel={stepIndex === 0 ? "Close" : "Previous step"}
          />
          <Text style={styles.topTitle}>New trip</Text>
          <View style={styles.topSpacer} />
        </View>

        <StepProgress step={stepIndex + 1} total={STEPS.length} />

        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>{step.title}</Text>
          <Text style={styles.subtitle}>{step.subtitle}</Text>
          <StepComponent
            draft={draft}
            updateDraft={updateDraft}
            errors={errors}
            friendsState={friendsState}
            invitedFriends={invitedFriends}
          />
        </ScrollView>

        <View style={styles.footer}>
          {createError ? <Text style={styles.error}>{createError}</Text> : null}
          <PrimaryButton title={nextTitle} onPress={goNext} loading={creating} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    height: 42,
    marginTop: 12,
    marginHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 17,
  },
  topSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.6,
  },
  subtitle: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  error: {
    marginBottom: spacing.sm,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 13,
    textAlign: "center",
  },
});
