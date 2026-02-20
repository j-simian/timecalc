import { CalendarDuration, DimensionalValue } from "./types";

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

function formatDate(dv: DimensionalValue): string {
  const y = dv.dateYear!;
  const m = pad2(dv.dateMonth!);
  const d = pad2(dv.dateDay!);
  return `${y}-${m}-${d}`;
}

function formatNum(n: number): string {
  if (Number.isInteger(n)) return n.toString();
  const s = n.toPrecision(10);
  return parseFloat(s).toString();
}

// Units for greedy decomposition (no weeks)
const DURATION_UNITS = [
  { singular: "year", plural: "years", factor: 31556952 },
  { singular: "month", plural: "months", factor: 2629746 },
  { singular: "day", plural: "days", factor: 86400 },
  { singular: "hour", plural: "hours", factor: 3600 },
  { singular: "minute", plural: "minutes", factor: 60 },
  { singular: "second", plural: "seconds", factor: 1 },
];

function unitLabel(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

function formatCalendarDuration(cal: CalendarDuration, negative: boolean): string {
  const parts: string[] = [];
  if (cal.years > 0) parts.push(`${cal.years} ${unitLabel(cal.years, "year", "years")}`);
  if (cal.months > 0) parts.push(`${cal.months} ${unitLabel(cal.months, "month", "months")}`);
  if (cal.days > 0) parts.push(`${cal.days} ${unitLabel(cal.days, "day", "days")}`);
  if (parts.length === 0) return "0 days";
  const result = parts.join(", ");
  return negative ? `-${result}` : result;
}

function formatDecomposedDuration(totalSeconds: number): string {
  const negative = totalSeconds < 0;
  let remaining = Math.round(Math.abs(totalSeconds) * 1000) / 1000; // ms precision
  const parts: string[] = [];

  for (const unit of DURATION_UNITS) {
    if (unit.factor === 1) {
      // Seconds — include fractional
      if (remaining > 0.0005 || parts.length === 0) {
        const val = Math.round(remaining * 1000) / 1000;
        if (val > 0 || parts.length === 0) {
          parts.push(`${formatNum(val)} ${unitLabel(val, unit.singular, unit.plural)}`);
        }
      }
    } else {
      const count = Math.floor(remaining / unit.factor);
      if (count > 0) {
        parts.push(`${count} ${unitLabel(count, unit.singular, unit.plural)}`);
        remaining -= count * unit.factor;
        remaining = Math.max(0, remaining);
      }
    }
  }

  if (parts.length === 0) return "0 seconds";
  const result = parts.join(", ");
  return negative ? `-${result}` : result;
}

function formatDuration(dv: DimensionalValue): string {
  if (dv.calendarDuration) {
    return formatCalendarDuration(dv.calendarDuration, dv.value < 0);
  }
  return formatDecomposedDuration(dv.value);
}

function formatDistance(metres: number): string {
  const abs = Math.abs(metres);
  if (abs >= 1000) {
    return `${formatNum(metres / 1000)} km`;
  }
  return `${formatNum(metres)} m`;
}

function formatCompoundDimensions(value: number, dims: { time: number; distance: number }): string {
  let result = formatNum(value);
  const parts: string[] = [];
  if (dims.time !== 0) parts.push(dims.time === 1 ? "s" : `s^${dims.time}`);
  if (dims.distance !== 0) parts.push(dims.distance === 1 ? "m" : `m^${dims.distance}`);
  if (parts.length > 0) result += " " + parts.join("\u00B7");
  return result;
}

export function format(dv: DimensionalValue): string {
  if (dv.isDate) {
    return formatDate(dv);
  }

  const { time, distance } = dv.dimensions;

  if (time === 1 && distance === 0) {
    return formatDuration(dv);
  }

  if (time === 0 && distance === 1) {
    return formatDistance(dv.value);
  }

  if (time === 0 && distance === 0) {
    return formatNum(dv.value);
  }

  return formatCompoundDimensions(dv.value, dv.dimensions);
}
