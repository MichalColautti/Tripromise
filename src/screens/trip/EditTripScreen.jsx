import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import DateRangeSheet from "../../components/DateRangeSheet";
import EditCoverSheet from "./EditCoverSheet";
import PrimaryButton from "../../components/PrimaryButton";
import SelectField from "../../components/SelectField";
import ScreenHeader from "../../components/ScreenHeader";
import TextField from "../../components/TextField";
import TextLink from "../../components/TextLink";
import TripCover from "../../components/TripCover";
import { colors, fonts, spacing } from "../../constants/theme";
import useAuth from "../../hooks/useAuth";
import { useTrip } from "../../hooks/useTrips";
import { saveTripEdits } from "../../services/tripService";
import { MAX_TRIP_NAME_LENGTH } from "../createTrip/tripDraft";
import { formatDateRange } from "../../utils/dates";
import EditablePollCard from "./EditablePollCard";
import NewPollSheet from "./NewPollSheet";

const MAX_DESCRIPTION_LENGTH = 300;
const MAX_DESTINATION_LENGTH = 60;

function copyPolls(polls = []) {
  return polls.map((poll) => ({
    ...poll,
    options: (poll.options ?? []).map((option) => ({
      ...option,
      voterIds: [...(option.voterIds ?? [])],
    })),
  }));
}

function makeDraft(trip) {
  return {
    tripId: trip.id,
    name: trip.name ?? "",
    description: trip.description ?? "",
    destination: trip.destination ?? "",
    destinationSource: trip.destinationSource ?? null,
    startDate: trip.startDate ?? null,
    endDate: trip.endDate ?? null,
    datesSource: trip.datesSource ?? null,
    cover: trip.cover,
    polls: copyPolls(trip.polls),
  };
}

function getPollError(poll) {
  if (poll.type === "dates") {
    const seenRanges = new Set();
    for (const option of poll.options) {
      if (!option.startDate) {
        return "Choose dates for every option.";
      }
      const range = `${option.startDate}|${option.endDate ?? option.startDate}`;
      if (seenRanges.has(range)) {
        return "Date options must be different.";
      }
      seenRanges.add(range);
    }
    return null;
  }

  const seenLabels = new Set();
  for (const option of poll.options) {
    const label = option.label?.trim() ?? "";
    if (!label) {
      return "Enter a value for every option.";
    }
    const key = label.toLowerCase();
    if (seenLabels.has(key)) {
      return "Vote options must be different.";
    }
    seenLabels.add(key);
  }
  return null;
}

function createCustomPoll(userId, { question, options, allowMultiple }) {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id: `poll-${suffix}`,
    type: "custom",
    question: question.trim(),
    allowMultiple,
    createdBy: userId,
    status: "open",
    winnerId: null,
    options: options.map((label, index) => ({
      id: `option-${suffix}-${index}`,
      label: label.trim(),
      voterIds: [],
    })),
  };
}

export default function EditTripScreen({ navigation, route }) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const trip = useTrip(tripId);

  if (!trip) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <ScreenHeader title="Edit trip" onBack={() => navigation.goBack()} />
        <Text style={styles.stateMessage}>This trip is no longer available.</Text>
      </SafeAreaView>
    );
  }

  if (trip.ownerId !== user?.id) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <ScreenHeader title="Edit trip" onBack={() => navigation.goBack()} />
        <Text style={styles.stateMessage}>
          Only the trip organizer can edit this trip.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <EditTripForm
      key={trip.id}
      trip={trip}
      userId={user.id}
      navigation={navigation}
    />
  );
}

function EditTripForm({ trip, userId, navigation }) {
  const [draft, setDraft] = useState(() => (trip ? makeDraft(trip) : null));
  const [originalPolls] = useState(() =>
    trip ? copyPolls(trip.polls) : [],
  );
  const [coverSheetOpen, setCoverSheetOpen] = useState(false);
  const [coverSelection, setCoverSelection] = useState(() => trip.cover);
  const [collapsedPollIds, setCollapsedPollIds] = useState(() => new Set());
  const [dateEdit, setDateEdit] = useState(null);
  const [tripDatesOpen, setTripDatesOpen] = useState(false);
  const [newPollOpen, setNewPollOpen] = useState(false);
  const [errors, setErrors] = useState({ name: "", polls: {} });
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  const updateField = (field, value) => {
    setDraft((current) => ({
      ...current,
      [field]: value,
      ...(field === "destination" ? { destinationSource: "organizer" } : {}),
    }));
    setSaveError(null);
    if (field === "name") {
      setErrors((current) => ({ ...current, name: "" }));
    }
  };

  const updatePoll = (pollId, update) => {
    setDraft((current) => ({
      ...current,
      polls: current.polls.map((poll) =>
        poll.id === pollId ? update(poll) : poll,
      ),
    }));
    setSaveError(null);
    setErrors((current) => {
      const polls = { ...current.polls };
      delete polls[pollId];
      return { ...current, polls };
    });
  };

  const deletePoll = (pollId) => {
    setDraft((current) => ({
      ...current,
      polls: current.polls.filter((poll) => poll.id !== pollId),
    }));
    setCollapsedPollIds((current) => {
      const next = new Set(current);
      next.delete(pollId);
      return next;
    });
    setErrors((current) => {
      const polls = { ...current.polls };
      delete polls[pollId];
      return { ...current, polls };
    });
    setSaveError(null);
  };

  const togglePoll = (pollId) => {
    setCollapsedPollIds((current) => {
      const next = new Set(current);
      if (next.has(pollId)) {
        next.delete(pollId);
      } else {
        next.add(pollId);
      }
      return next;
    });
  };

  const reopenPoll = (poll) => {
    const winner = poll.options.find((option) => option.id === poll.winnerId);
    const winnerEndDate = winner?.endDate ?? winner?.startDate;
    const tripEndDate = draft.endDate ?? draft.startDate;
    const clearsVotedDestination =
      poll.type === "destination" &&
      draft.destinationSource === "vote" &&
      winner?.label &&
      draft.destination.trim() === winner.label.trim();
    const clearsVotedDates =
      poll.type === "dates" &&
      draft.datesSource === "vote" &&
      draft.startDate === winner?.startDate &&
      tripEndDate === winnerEndDate;

    setDraft((current) => ({
      ...current,
      polls: current.polls.map((currentPoll) =>
        currentPoll.id === poll.id
          ? { ...currentPoll, status: "open", winnerId: null }
          : currentPoll,
      ),
      ...(clearsVotedDestination ? { destination: "" } : {}),
      ...(clearsVotedDates ? { startDate: null, endDate: null } : {}),
    }));
    setSaveError(null);
    setErrors((current) => {
      const polls = { ...current.polls };
      delete polls[poll.id];
      return { ...current, polls };
    });
  };

  const validate = () => {
    const nextErrors = { name: "", polls: {} };
    if (!draft.name.trim()) {
      nextErrors.name = "Give your trip a name.";
    }
    for (const poll of draft.polls) {
      if (poll.status === "open") {
        const pollError = getPollError(poll);
        if (pollError) {
          nextErrors.polls[poll.id] = pollError;
        }
      }
    }
    setErrors(nextErrors);

    const invalidPollIds = new Set(Object.keys(nextErrors.polls));
    setCollapsedPollIds((current) =>
      new Set([...current].filter((pollId) => !invalidPollIds.has(pollId))),
    );

    return !nextErrors.name && invalidPollIds.size === 0;
  };

  const handleSave = async () => {
    if (!draft || !validate()) {
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      await saveTripEdits(trip.id, userId, {
        name: draft.name,
        description: draft.description,
        destination: draft.destination,
        destinationSource: draft.destinationSource,
        startDate: draft.startDate,
        endDate: draft.endDate,
        datesSource: draft.datesSource,
        cover: draft.cover,
        originalPolls,
        polls: draft.polls,
      });
      navigation.goBack();
    } catch (error) {
      setSaveError(
        error?.message ===
          "A vote changed while you were editing. Please reopen the editor and try again."
          ? error.message
          : "Could not save your changes. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const orderedPolls = draft
    ? [...draft.polls].sort((first, second) => {
        if (first.status === second.status) {
          return 0;
        }
        return first.status === "open" ? -1 : 1;
      })
    : [];

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <ScreenHeader title="Edit trip" onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.coverPreview}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit trip cover"
              onPress={() => {
                setCoverSelection(draft.cover);
                setCoverSheetOpen(true);
              }}
              style={styles.coverButton}
            >
              <TripCover cover={draft.cover} size={104} />
              <View style={styles.coverEditBadge}>
                <Ionicons name="pencil-outline" size={19} color={colors.link} />
              </View>
            </Pressable>
          </View>

          <TextField
            label="Trip name"
            value={draft.name}
            onChangeText={(value) => updateField("name", value)}
            error={errors.name}
            placeholder="Summer in Lisbon"
            maxLength={MAX_TRIP_NAME_LENGTH}
            autoCapitalize="sentences"
            returnKeyType="next"
          />

          <TextField
            label="Description"
            value={draft.description}
            onChangeText={(value) => updateField("description", value)}
            placeholder="Add description..."
            multiline
            maxLength={MAX_DESCRIPTION_LENGTH}
            textAlignVertical="top"
            inputStyle={styles.descriptionInput}
          />

          {draft.destinationSource === "vote" ? (
            <Text style={styles.fieldHint}>
              Destination is decided by the trip vote.
            </Text>
          ) : (
            <TextField
              label="Destination"
              value={draft.destination}
              onChangeText={(value) => updateField("destination", value)}
              placeholder="Add destination..."
              maxLength={MAX_DESTINATION_LENGTH}
              autoCapitalize="words"
              returnKeyType="done"
            />
          )}

          {draft.datesSource === "vote" ? (
            <Text style={styles.fieldHint}>
              Dates are decided by the trip vote.
            </Text>
          ) : (
            <View style={styles.dateField}>
              <Text style={styles.fieldLabel}>Dates</Text>
              <SelectField
                icon="calendar-outline"
                value={formatDateRange(draft.startDate, draft.endDate)}
                placeholder="Choose dates"
                onPress={() => setTripDatesOpen(true)}
              />
            </View>
          )}

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Trip votes</Text>
            <Text style={styles.sectionDescription}>
              Manage the votes for this trip.
            </Text>
          </View>

          {orderedPolls.length ? (
            <View style={styles.pollList}>
              {orderedPolls.map((poll) => (
                <EditablePollCard
                  key={poll.id}
                  poll={poll}
                  expanded={!collapsedPollIds.has(poll.id)}
                  error={errors.polls[poll.id]}
                  onToggle={() => togglePoll(poll.id)}
                  onChangeOption={(optionId, label) =>
                    updatePoll(poll.id, (currentPoll) => ({
                      ...currentPoll,
                      options: currentPoll.options.map((option) =>
                        option.id === optionId ? { ...option, label } : option,
                      ),
                    }))
                  }
                  onDeleteOption={(optionId) =>
                    updatePoll(poll.id, (currentPoll) => ({
                      ...currentPoll,
                      options: currentPoll.options.filter(
                        (option) => option.id !== optionId,
                      ),
                    }))
                  }
                  onDeletePoll={() => deletePoll(poll.id)}
                  onEditDateOption={(option) =>
                    setDateEdit({
                      pollId: poll.id,
                      optionId: option.id,
                      initialRange: {
                        startDate: option.startDate,
                        endDate: option.endDate,
                      },
                    })
                  }
                  onReopen={() => reopenPoll(poll)}
                />
              ))}
            </View>
          ) : (
            <Text style={styles.emptyPolls}>No votes yet.</Text>
          )}

          <TextLink
            title="+ Add vote"
            onPress={() => setNewPollOpen(true)}
            style={styles.addVote}
          />

          {saveError ? <Text style={styles.saveError}>{saveError}</Text> : null}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            title="Save changes"
            onPress={handleSave}
            loading={saving}
            disabled={saving}
          />
        </View>
      </KeyboardAvoidingView>

      <DateRangeSheet
        visible={tripDatesOpen}
        title="Trip dates"
        initialRange={{
          startDate: draft.startDate,
          endDate: draft.endDate,
        }}
        onClose={() => setTripDatesOpen(false)}
        onConfirm={(range) => {
          setDraft((current) => ({
            ...current,
            ...range,
            datesSource: "organizer",
          }));
          setSaveError(null);
          setTripDatesOpen(false);
        }}
      />

      <DateRangeSheet
        visible={Boolean(dateEdit)}
        title="Edit date option"
        initialRange={dateEdit?.initialRange}
        onClose={() => setDateEdit(null)}
        onConfirm={(range) => {
          if (dateEdit) {
            updatePoll(dateEdit.pollId, (poll) => ({
              ...poll,
              options: poll.options.map((option) =>
                option.id === dateEdit.optionId
                  ? { ...option, ...range }
                  : option,
              ),
            }));
          }
          setDateEdit(null);
        }}
      />

      <NewPollSheet
        visible={newPollOpen}
        onClose={() => setNewPollOpen(false)}
        onSubmit={(poll) => {
          const newPoll = createCustomPoll(userId, poll);
          setDraft((current) => ({
            ...current,
            polls: [...current.polls, newPoll],
          }));
          setSaveError(null);
        }}
      />

      <EditCoverSheet
        visible={coverSheetOpen}
        cover={coverSelection}
        onChange={setCoverSelection}
        onClose={() => setCoverSheetOpen(false)}
        onApply={() => {
          updateField("cover", coverSelection);
          setCoverSheetOpen(false);
        }}
      />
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
  content: {
    paddingHorizontal: 24,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  coverPreview: {
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  coverButton: {
    position: "relative",
  },
  coverEditBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    backgroundColor: "#D9EEE8",
    borderWidth: 2,
    borderColor: colors.background,
  },
  descriptionInput: {
    height: 100,
    paddingTop: 14,
    paddingBottom: 14,
  },
  dateField: {
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    marginBottom: spacing.sm,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  fieldHint: {
    marginBottom: spacing.lg,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionHeading: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 20,
  },
  sectionDescription: {
    marginTop: 4,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  pollList: {
    gap: 12,
  },
  emptyPolls: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  addVote: {
    marginTop: spacing.md,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 12,
    backgroundColor: "#D9EEE8",
  },
  saveError: {
    marginTop: spacing.md,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: colors.background,
  },
  stateMessage: {
    margin: 24,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
});
