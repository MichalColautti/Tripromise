import { defaultCover } from "../../constants/tripCovers";

export const MAX_TRIP_NAME_LENGTH = 60;

export function createEmptyDraft() {
  return {
    invitedIds: [],
    name: "",
    description: "",
    destinationMode: "later",
    destination: "",
    destinationOptions: ["", ""],
    datesMode: "later",
    dates: null,
    dateOptions: [],
    cover: defaultCover,
  };
}

export function cleanOptions(options) {
  const seen = new Set();
  return options
    .map((option) => option.trim())
    .filter((option) => {
      const key = option.toLowerCase();
      if (!option || seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
}

export function validateStep(stepKey, draft) {
  const errors = {};

  if (stepKey === "basics" && !draft.name.trim()) {
    errors.name = "Give your trip a name.";
  }

  if (stepKey === "plan") {
    if (draft.destinationMode === "set" && !draft.destination.trim()) {
      errors.destination = "Enter a destination or pick another option.";
    }
    if (draft.destinationMode === "vote" && cleanOptions(draft.destinationOptions).length < 2) {
      errors.destinationOptions = "Add at least two different destinations to vote on.";
    }
    if (draft.datesMode === "set" && !draft.dates) {
      errors.dates = "Choose dates or pick another option.";
    }
    if (draft.datesMode === "vote" && draft.dateOptions.length < 2) {
      errors.dateOptions = "Add at least two date options to vote on.";
    }
  }

  return errors;
}
