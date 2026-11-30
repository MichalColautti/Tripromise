import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import DateOptionList from "../../components/DateOptionList";
import DateRangeSheet from "../../components/DateRangeSheet";
import OptionListEditor from "../../components/OptionListEditor";
import SectionLabel from "../../components/SectionLabel";
import SegmentedControl from "../../components/SegmentedControl";
import SelectField from "../../components/SelectField";
import TextField from "../../components/TextField";
import { colors, fonts, spacing } from "../../constants/theme";
import { formatDateRange } from "../../utils/dates";

const MODES = [
  { value: "later", label: "Later" },
  { value: "set", label: "Set now" },
  { value: "vote", label: "Group vote" },
];

function ModeHint({ mode, topic }) {
  if (mode === "later") {
    return <Text style={styles.hint}>You can set the {topic} or start a vote later.</Text>;
  }
  if (mode === "vote") {
    return (
      <Text style={styles.hint}>
        Add options and everyone in the trip votes. You close the vote when you're ready.
      </Text>
    );
  }
  return null;
}

export default function PlanStep({ draft, updateDraft, errors }) {
  const [dateSheet, setDateSheet] = useState(null);

  const confirmDates = (range) => {
    if (dateSheet === "set") {
      updateDraft({ dates: range });
    } else {
      const exists = draft.dateOptions.some(
        (option) => option.startDate === range.startDate && option.endDate === range.endDate,
      );
      if (!exists) {
        updateDraft({ dateOptions: [...draft.dateOptions, range] });
      }
    }
    setDateSheet(null);
  };

  return (
    <>
      <SectionLabel>Destination</SectionLabel>
      <SegmentedControl
        options={MODES}
        value={draft.destinationMode}
        onChange={(destinationMode) => updateDraft({ destinationMode })}
      />
      <View style={styles.modeBody}>
        <ModeHint mode={draft.destinationMode} topic="destination" />
        {draft.destinationMode === "set" ? (
          <TextField
            value={draft.destination}
            onChangeText={(destination) => updateDraft({ destination })}
            error={errors.destination}
            placeholder="Lisbon, Portugal"
            maxLength={60}
            style={styles.flatField}
          />
        ) : null}
        {draft.destinationMode === "vote" ? (
          <OptionListEditor
            options={draft.destinationOptions}
            onChange={(destinationOptions) => updateDraft({ destinationOptions })}
            placeholder="Destination"
            error={errors.destinationOptions}
          />
        ) : null}
      </View>

      <SectionLabel style={styles.sectionGap}>Dates</SectionLabel>
      <SegmentedControl
        options={MODES}
        value={draft.datesMode}
        onChange={(datesMode) => updateDraft({ datesMode })}
      />
      <View style={styles.modeBody}>
        <ModeHint mode={draft.datesMode} topic="dates" />
        {draft.datesMode === "set" ? (
          <SelectField
            icon="calendar-outline"
            value={draft.dates ? formatDateRange(draft.dates.startDate, draft.dates.endDate) : ""}
            placeholder="Choose dates"
            onPress={() => setDateSheet("set")}
            error={errors.dates}
          />
        ) : null}
        {draft.datesMode === "vote" ? (
          <DateOptionList
            options={draft.dateOptions}
            onRemove={(index) =>
              updateDraft({
                dateOptions: draft.dateOptions.filter((_, optionIndex) => optionIndex !== index),
              })
            }
            onAdd={() => setDateSheet("vote")}
            error={errors.dateOptions}
          />
        ) : null}
      </View>

      <DateRangeSheet
        visible={dateSheet !== null}
        title={dateSheet === "set" ? "Trip dates" : "Add a date option"}
        initialRange={dateSheet === "set" ? draft.dates : null}
        onClose={() => setDateSheet(null)}
        onConfirm={confirmDates}
      />
    </>
  );
}

const styles = StyleSheet.create({
  modeBody: {
    marginTop: spacing.md,
  },
  hint: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: spacing.sm,
  },
  flatField: {
    marginBottom: 0,
  },
  sectionGap: {
    marginTop: spacing.xl,
  },
});
