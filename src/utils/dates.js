const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function pad(value) {
  return String(value).padStart(2, "0");
}

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function todayISO() {
  return toISODate(new Date());
}

export function daysFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function formatMonthTitle(year, month) {
  return `${MONTHS[month]} ${year}`;
}

export function formatDateRange(startDate, endDate) {
  if (!startDate) {
    return "";
  }

  const start = parseISODate(startDate);
  const end = parseISODate(endDate ?? startDate);
  const startLabel = `${SHORT_MONTHS[start.getMonth()]} ${start.getDate()}`;
  const endLabel = `${SHORT_MONTHS[end.getMonth()]} ${end.getDate()}`;

  if (startDate === (endDate ?? startDate)) {
    return `${startLabel}, ${start.getFullYear()}`;
  }
  if (start.getFullYear() !== end.getFullYear()) {
    return `${startLabel}, ${start.getFullYear()} – ${endLabel}, ${end.getFullYear()}`;
  }
  if (start.getMonth() === end.getMonth()) {
    return `${startLabel}–${end.getDate()}, ${start.getFullYear()}`;
  }
  return `${startLabel} – ${endLabel}, ${start.getFullYear()}`;
}

export function countNights(startDate, endDate) {
  const start = parseISODate(startDate);
  const end = parseISODate(endDate ?? startDate);
  return Math.round((end - start) / 86400000);
}

export function getMonthWeeks(year, month) {
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array(firstWeekday).fill(null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(toISODate(new Date(year, month, day)));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }
  return weeks;
}

export function formatMessageTime(date) {
  if (!date) {
    return "";
  }
  const hours = date.getHours();
  return `${hours % 12 || 12}:${pad(date.getMinutes())} ${hours < 12 ? "AM" : "PM"}`;
}

export function formatChatTime(date) {
  if (!date) {
    return "";
  }
  const today = todayISO();
  const day = toISODate(date);
  if (day === today) {
    return formatMessageTime(date);
  }
  if (day === daysFromToday(-1)) {
    return "Yesterday";
  }
  return `${SHORT_MONTHS[date.getMonth()]} ${date.getDate()}`;
}
