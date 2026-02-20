import { Dimensions } from "./types";

export type UnitDef = {
  name: string;
  aliases: string[];
  factor: number; // multiplier to convert to base unit (seconds or metres)
  dimensions: Dimensions;
};

const timeUnits: UnitDef[] = [
  { name: "ms", aliases: ["ms", "millisecond", "milliseconds"], factor: 0.001, dimensions: { time: 1, distance: 0 } },
  { name: "s", aliases: ["s", "sec", "second", "seconds"], factor: 1, dimensions: { time: 1, distance: 0 } },
  { name: "min", aliases: ["min", "mins", "minute", "minutes"], factor: 60, dimensions: { time: 1, distance: 0 } },
  { name: "h", aliases: ["h", "hr", "hour", "hours"], factor: 3600, dimensions: { time: 1, distance: 0 } },
  { name: "day", aliases: ["d", "day", "days"], factor: 86400, dimensions: { time: 1, distance: 0 } },
  { name: "week", aliases: ["w", "week", "weeks"], factor: 604800, dimensions: { time: 1, distance: 0 } },
  { name: "month", aliases: ["month", "months"], factor: 2629746, dimensions: { time: 1, distance: 0 } }, // average month ~30.44 days
  { name: "year", aliases: ["y", "year", "years"], factor: 31556952, dimensions: { time: 1, distance: 0 } }, // average year ~365.25 days
];

const distanceUnits: UnitDef[] = [
  { name: "mm", aliases: ["mm", "millimeter", "millimeters"], factor: 0.001, dimensions: { time: 0, distance: 1 } },
  { name: "cm", aliases: ["cm", "centimeter", "centimeters"], factor: 0.01, dimensions: { time: 0, distance: 1 } },
  { name: "m", aliases: ["m", "meter", "meters", "metre", "metres"], factor: 1, dimensions: { time: 0, distance: 1 } },
  { name: "km", aliases: ["km", "kilometer", "kilometers"], factor: 1000, dimensions: { time: 0, distance: 1 } },
  { name: "mi", aliases: ["mi", "mile", "miles"], factor: 1609.344, dimensions: { time: 0, distance: 1 } },
  { name: "ft", aliases: ["ft", "foot", "feet"], factor: 0.3048, dimensions: { time: 0, distance: 1 } },
  { name: "yd", aliases: ["yd", "yard", "yards"], factor: 0.9144, dimensions: { time: 0, distance: 1 } },
  { name: "marathon", aliases: ["marathon", "marathons"], factor: 42195, dimensions: { time: 0, distance: 1 } },
];

const allUnits = [...timeUnits, ...distanceUnits];

// Build lookup: alias → UnitDef
const aliasMap = new Map<string, UnitDef>();
for (const u of allUnits) {
  for (const alias of u.aliases) {
    aliasMap.set(alias.toLowerCase(), u);
  }
}

export function lookupUnit(name: string): UnitDef | undefined {
  return aliasMap.get(name.toLowerCase());
}

export function isUnitName(name: string): boolean {
  return aliasMap.has(name.toLowerCase());
}

export function isTimeUnit(name: string): boolean {
  const u = lookupUnit(name);
  return u !== undefined && u.dimensions.time === 1 && u.dimensions.distance === 0;
}

export function isHourUnit(name: string): boolean {
  const u = lookupUnit(name);
  return u !== undefined && u.name === "h";
}

// Units valid as a leading time unit after a time literal (s, min, h)
export function isTimeLiteralUnit(name: string): boolean {
  const u = lookupUnit(name);
  return u !== undefined && u.dimensions.time === 1 && u.dimensions.distance === 0 && u.factor <= 3600;
}
