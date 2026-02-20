// --- Tokens ---

export enum TokenType {
  NUMBER = "NUMBER",
  TIME_LITERAL = "TIME_LITERAL",
  DATE_LITERAL = "DATE_LITERAL",
  UNIT = "UNIT",
  PLUS = "PLUS",
  MINUS = "MINUS",
  STAR = "STAR",
  SLASH = "SLASH",
  CARET = "CARET",
  LPAREN = "LPAREN",
  RPAREN = "RPAREN",
  EOF = "EOF",
}

export type Token = {
  type: TokenType;
  value: string;
  pos: number;
};

// --- AST ---

export type NumberLiteral = { kind: "NumberLiteral"; value: number };
export type TimeLiteral = { kind: "TimeLiteral"; parts: number[] };
export type DateLiteral = { kind: "DateLiteral"; year: number; month: number; day: number };
export type UnitRef = { kind: "UnitRef"; name: string };

export type UnitFactor = {
  unitName: string;
  exponent: number;
};

export type ValueWithUnit = {
  kind: "ValueWithUnit";
  value: ASTNode;
  units: UnitFactor[];
};

export type BinaryOp = {
  kind: "BinaryOp";
  op: "+" | "-" | "*" | "/";
  left: ASTNode;
  right: ASTNode;
};

export type UnaryMinus = {
  kind: "UnaryMinus";
  operand: ASTNode;
};

export type Power = {
  kind: "Power";
  base: ASTNode;
  exponent: number;
};

export type ASTNode =
  | NumberLiteral
  | TimeLiteral
  | DateLiteral
  | UnitRef
  | ValueWithUnit
  | BinaryOp
  | UnaryMinus
  | Power;

// --- Dimensional values ---

export type Dimensions = {
  time: number;
  distance: number;
};

export type CalendarDuration = {
  years: number;
  months: number;
  days: number;
};

export type DimensionalValue = {
  value: number;
  dimensions: Dimensions;
  isDate: boolean;
  // For date values, store the date components for calendar-aware arithmetic
  dateYear?: number;
  dateMonth?: number;
  dateDay?: number;
  // For date-date subtraction, store the exact calendar breakdown
  calendarDuration?: CalendarDuration;
};
