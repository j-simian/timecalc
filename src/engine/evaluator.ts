import { ASTNode, CalendarDuration, DimensionalValue, Dimensions, UnitFactor } from "./types";
import { lookupUnit, isTimeUnit, isTimeLiteralUnit, isHourUnit } from "./units";

const ZERO_DIM: Dimensions = { time: 0, distance: 0 };

function dimEqual(a: Dimensions, b: Dimensions): boolean {
  return a.time === b.time && a.distance === b.distance;
}

function addDim(a: Dimensions, b: Dimensions): Dimensions {
  return { time: a.time + b.time, distance: a.distance + b.distance };
}

function subDim(a: Dimensions, b: Dimensions): Dimensions {
  return { time: a.time - b.time, distance: a.distance - b.distance };
}

function scaleDim(d: Dimensions, n: number): Dimensions {
  return { time: d.time * n, distance: d.distance * n };
}

function dateToEpochDays(year: number, month: number, day: number): number {
  // Simple conversion to days since epoch for arithmetic
  const d = new Date(Date.UTC(year, month - 1, day));
  return Math.round(d.getTime() / 86400000);
}

function epochDaysToDate(days: number): { year: number; month: number; day: number } {
  const d = new Date(days * 86400000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function addDurationToDate(
  year: number, month: number, day: number,
  seconds: number
): { year: number; month: number; day: number } {
  const days = seconds / 86400;
  const epochDays = dateToEpochDays(year, month, day);
  return epochDaysToDate(epochDays + days);
}

function subtractDates(
  y1: number, m1: number, d1: number,
  y2: number, m2: number, d2: number,
): number {
  const days1 = dateToEpochDays(y1, m1, d1);
  const days2 = dateToEpochDays(y2, m2, d2);
  return (days1 - days2) * 86400;
}

function calendarDiff(
  y1: number, m1: number, d1: number,
  y2: number, m2: number, d2: number,
): CalendarDuration {
  // Compute |date1 - date2| as calendar components (always non-negative)
  const epoch1 = dateToEpochDays(y1, m1, d1);
  const epoch2 = dateToEpochDays(y2, m2, d2);

  // Ensure later - earlier
  let ly: number, lm: number, ld: number, ey: number, em: number, ed: number;
  if (epoch1 >= epoch2) {
    [ly, lm, ld, ey, em, ed] = [y1, m1, d1, y2, m2, d2];
  } else {
    [ly, lm, ld, ey, em, ed] = [y2, m2, d2, y1, m1, d1];
  }

  let years = ly - ey;
  let months = lm - em;
  let days = ld - ed;

  if (days < 0) {
    months--;
    // Days in the month before the later date
    const daysInPrevMonth = new Date(Date.UTC(ly, lm - 1, 0)).getUTCDate();
    days += daysInPrevMonth;
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  return { years, months, days };
}

// Resolve time literal parts to seconds.
// Default (2-part): MM:SS. If hourContext, 2-part becomes HH:MM.
// 3-part is always HH:MM:SS.
function resolveTimeParts(parts: number[], hourContext: boolean): number {
  if (parts.length === 2) {
    if (hourContext) {
      return parts[0] * 3600 + parts[1] * 60;
    }
    return parts[0] * 60 + parts[1];
  }
  // 3 parts: always HH:MM:SS
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

function applyUnits(
  baseValue: number,
  baseDim: Dimensions,
  units: UnitFactor[],
  isTimeLiteral: boolean,
): { value: number; dimensions: Dimensions } {
  let value = baseValue;
  let dimensions = { ...baseDim };

  for (let i = 0; i < units.length; i++) {
    const uf = units[i];
    const unitDef = lookupUnit(uf.unitName);
    if (!unitDef) throw new Error(`Unknown unit: ${uf.unitName}`);

    // Absorption rule: if the base is a time literal and this is the first unit
    // and it's a time unit, skip applying this unit's factor and dimension
    // (the time literal already provides the time value+dimension)
    if (isTimeLiteral && i === 0 && isTimeUnit(uf.unitName)) {
      // Drop this leading time unit entirely — the TimeLiteral already
      // contributed seconds and {time:1}. We don't multiply by the unit's
      // factor or add its dimension.
      continue;
    }

    // Apply: multiply by factor^exponent, add dimension*exponent
    if (uf.exponent >= 0) {
      for (let e = 0; e < uf.exponent; e++) {
        value *= unitDef.factor;
        dimensions = addDim(dimensions, unitDef.dimensions);
      }
    } else {
      for (let e = 0; e < -uf.exponent; e++) {
        value /= unitDef.factor;
        dimensions = subDim(dimensions, unitDef.dimensions);
      }
    }
  }

  return { value, dimensions };
}

export function evaluate(node: ASTNode): DimensionalValue {
  switch (node.kind) {
    case "NumberLiteral":
      return { value: node.value, dimensions: { ...ZERO_DIM }, isDate: false };

    case "TimeLiteral":
      return { value: resolveTimeParts(node.parts, false), dimensions: { time: 1, distance: 0 }, isDate: false };

    case "DateLiteral":
      return {
        value: 0,
        dimensions: { ...ZERO_DIM },
        isDate: true,
        dateYear: node.year,
        dateMonth: node.month,
        dateDay: node.day,
      };

    case "UnitRef": {
      const unitDef = lookupUnit(node.name);
      if (!unitDef) throw new Error(`Unknown unit: ${node.name}`);
      return {
        value: unitDef.factor,
        dimensions: { ...unitDef.dimensions },
        isDate: false,
      };
    }

    case "ValueWithUnit": {
      if (node.value.kind === "DateLiteral") throw new Error("Cannot apply units to a date");

      let base: DimensionalValue;
      let isTimeLit = false;
      if (node.value.kind === "TimeLiteral") {
        isTimeLit = true;
        const leadingUnit = node.units[0]?.unitName;
        // Reject time literals with large time units (day, week, month, year)
        if (leadingUnit && isTimeUnit(leadingUnit) && !isTimeLiteralUnit(leadingUnit)) {
          throw new Error(`Cannot use time literal with unit '${leadingUnit}'`);
        }
        const hourContext = leadingUnit !== undefined && isHourUnit(leadingUnit);
        const seconds = resolveTimeParts(node.value.parts, hourContext);
        base = { value: seconds, dimensions: { time: 1, distance: 0 }, isDate: false };
      } else {
        base = evaluate(node.value);
      }

      const result = applyUnits(base.value, base.dimensions, node.units, isTimeLit);
      return { value: result.value, dimensions: result.dimensions, isDate: false };
    }

    case "UnaryMinus": {
      const operand = evaluate(node.operand);
      if (operand.isDate) throw new Error("Cannot negate a date");
      return { ...operand, value: -operand.value };
    }

    case "Power": {
      const base = evaluate(node.base);
      if (base.isDate) throw new Error("Cannot exponentiate a date");
      return {
        value: Math.pow(base.value, node.exponent),
        dimensions: scaleDim(base.dimensions, node.exponent),
        isDate: false,
      };
    }

    case "BinaryOp":
      return evaluateBinaryOp(node.op, evaluate(node.left), evaluate(node.right));
  }
}

function evaluateBinaryOp(
  op: "+" | "-" | "*" | "/",
  left: DimensionalValue,
  right: DimensionalValue,
): DimensionalValue {
  switch (op) {
    case "+": return evalAdd(left, right);
    case "-": return evalSubtract(left, right);
    case "*": return evalMultiply(left, right);
    case "/": return evalDivide(left, right);
  }
}

function evalAdd(a: DimensionalValue, b: DimensionalValue): DimensionalValue {
  // date + duration or duration + date
  if (a.isDate && !b.isDate && dimEqual(b.dimensions, { time: 1, distance: 0 })) {
    const result = addDurationToDate(a.dateYear!, a.dateMonth!, a.dateDay!, b.value);
    return { value: 0, dimensions: { ...ZERO_DIM }, isDate: true, ...result, dateYear: result.year, dateMonth: result.month, dateDay: result.day };
  }
  if (b.isDate && !a.isDate && dimEqual(a.dimensions, { time: 1, distance: 0 })) {
    const result = addDurationToDate(b.dateYear!, b.dateMonth!, b.dateDay!, a.value);
    return { value: 0, dimensions: { ...ZERO_DIM }, isDate: true, ...result, dateYear: result.year, dateMonth: result.month, dateDay: result.day };
  }
  if (a.isDate && b.isDate) throw new Error("Cannot add two dates");
  if (a.isDate || b.isDate) throw new Error("Invalid date operation");

  if (!dimEqual(a.dimensions, b.dimensions)) {
    throw new Error("Dimension mismatch in addition");
  }
  return { value: a.value + b.value, dimensions: { ...a.dimensions }, isDate: false };
}

function evalSubtract(a: DimensionalValue, b: DimensionalValue): DimensionalValue {
  // date - duration
  if (a.isDate && !b.isDate && dimEqual(b.dimensions, { time: 1, distance: 0 })) {
    const result = addDurationToDate(a.dateYear!, a.dateMonth!, a.dateDay!, -b.value);
    return { value: 0, dimensions: { ...ZERO_DIM }, isDate: true, dateYear: result.year, dateMonth: result.month, dateDay: result.day };
  }
  // date - date = duration (with calendar-aware breakdown)
  if (a.isDate && b.isDate) {
    const seconds = subtractDates(a.dateYear!, a.dateMonth!, a.dateDay!, b.dateYear!, b.dateMonth!, b.dateDay!);
    const cal = calendarDiff(a.dateYear!, a.dateMonth!, a.dateDay!, b.dateYear!, b.dateMonth!, b.dateDay!);
    return { value: seconds, dimensions: { time: 1, distance: 0 }, isDate: false, calendarDuration: cal };
  }
  if (a.isDate || b.isDate) throw new Error("Invalid date operation");

  if (!dimEqual(a.dimensions, b.dimensions)) {
    throw new Error("Dimension mismatch in subtraction");
  }
  return { value: a.value - b.value, dimensions: { ...a.dimensions }, isDate: false };
}

function evalMultiply(a: DimensionalValue, b: DimensionalValue): DimensionalValue {
  if (a.isDate || b.isDate) throw new Error("Cannot multiply dates");
  return {
    value: a.value * b.value,
    dimensions: addDim(a.dimensions, b.dimensions),
    isDate: false,
  };
}

function evalDivide(a: DimensionalValue, b: DimensionalValue): DimensionalValue {
  if (a.isDate || b.isDate) throw new Error("Cannot divide dates");
  if (b.value === 0) throw new Error("Division by zero");
  return {
    value: a.value / b.value,
    dimensions: subDim(a.dimensions, b.dimensions),
    isDate: false,
  };
}
