import { Token, TokenType, ASTNode, UnitFactor } from "./types";
import { isTimeUnit } from "./units";

export function parse(tokens: Token[]): ASTNode {
  let pos = 0;

  function peek(): Token {
    return tokens[pos];
  }

  function advance(): Token {
    return tokens[pos++];
  }

  function expect(type: TokenType): Token {
    const t = peek();
    if (t.type !== type) {
      throw new Error(`Expected ${type} but got ${t.type} at position ${t.pos}`);
    }
    return advance();
  }

  // expression = additive
  function expression(): ASTNode {
    return additive();
  }

  // additive = multiplicative (('+' | '-') multiplicative)*
  function additive(): ASTNode {
    let left = multiplicative();
    while (peek().type === TokenType.PLUS || peek().type === TokenType.MINUS) {
      const op = advance().type === TokenType.PLUS ? "+" : "-";
      const right = multiplicative();
      left = { kind: "BinaryOp", op: op as "+" | "-", left, right };
    }
    return left;
  }

  // multiplicative = juxtaposed (('*' | '/') juxtaposed)*
  function multiplicative(): ASTNode {
    let left = juxtaposed();
    while (peek().type === TokenType.STAR || peek().type === TokenType.SLASH) {
      const op = advance().type === TokenType.STAR ? "*" : "/";
      const right = juxtaposed();
      left = { kind: "BinaryOp", op: op as "*" | "/", left, right };
    }
    return left;
  }

  // juxtaposed = unary (implicit '+' unary)*
  // "1 hour 10 mins" binds tighter than * and /
  function juxtaposed(): ASTNode {
    let left = unary();
    while (
      peek().type === TokenType.NUMBER ||
      peek().type === TokenType.TIME_LITERAL ||
      peek().type === TokenType.DATE_LITERAL
    ) {
      const right = unary();
      left = { kind: "BinaryOp", op: "+", left, right };
    }
    return left;
  }

  // unary = ('-' unary) | postfix
  function unary(): ASTNode {
    if (peek().type === TokenType.MINUS) {
      advance();
      const operand = unary();
      return { kind: "UnaryMinus", operand };
    }
    return postfix();
  }

  // postfix = primary unitSuffix?
  // If primary is a NUMBER or TIME_LITERAL followed by UNIT, parse as ValueWithUnit
  function postfix(): ASTNode {
    const node = primary();

    // Check for unit suffix after number or time literal
    if (
      (node.kind === "NumberLiteral" || node.kind === "TimeLiteral") &&
      peek().type === TokenType.UNIT
    ) {
      const units = parseUnitChain();
      return { kind: "ValueWithUnit", value: node, units };
    }

    return node;
  }

  // Parse a chain of units: UNIT (('/' | '*' | '^') (UNIT | NUMBER))*
  function parseUnitChain(): UnitFactor[] {
    const factors: UnitFactor[] = [];

    // First unit always has exponent +1
    const firstUnit = expect(TokenType.UNIT);
    let currentExponent = 1;

    // Check for ^ exponent on first unit
    if (peek().type === TokenType.CARET) {
      advance();
      const expToken = expect(TokenType.NUMBER);
      currentExponent = parseInt(expToken.value, 10);
    }
    factors.push({ unitName: firstUnit.value, exponent: currentExponent });

    // Continue parsing / or * followed by UNIT
    while (
      (peek().type === TokenType.SLASH || peek().type === TokenType.STAR) &&
      pos + 1 < tokens.length &&
      tokens[pos + 1].type === TokenType.UNIT
    ) {
      const op = advance(); // consume / or *
      const unitToken = expect(TokenType.UNIT);
      let exp = op.type === TokenType.SLASH ? -1 : 1;

      // Check for ^ exponent
      if (peek().type === TokenType.CARET) {
        advance();
        const expToken = expect(TokenType.NUMBER);
        exp *= parseInt(expToken.value, 10);
      }

      factors.push({ unitName: unitToken.value, exponent: exp });
    }

    return factors;
  }

  // primary = NUMBER | TIME_LITERAL | DATE_LITERAL | UNIT | '(' expression ')'
  function primary(): ASTNode {
    const t = peek();

    switch (t.type) {
      case TokenType.NUMBER: {
        advance();
        return { kind: "NumberLiteral", value: parseFloat(t.value) };
      }

      case TokenType.TIME_LITERAL: {
        advance();
        return { kind: "TimeLiteral", parts: parseTimeLiteralParts(t.value) };
      }

      case TokenType.DATE_LITERAL: {
        advance();
        const parts = t.value.split("-");
        return {
          kind: "DateLiteral",
          year: parseInt(parts[0], 10),
          month: parseInt(parts[1], 10),
          day: parseInt(parts[2], 10),
        };
      }

      case TokenType.UNIT: {
        // A bare unit like "km" — treat as UnitRef (will be handled in evaluator)
        advance();
        return { kind: "UnitRef", name: t.value };
      }

      case TokenType.LPAREN: {
        advance();
        const expr = expression();
        expect(TokenType.RPAREN);
        return expr;
      }

      default:
        throw new Error(`Unexpected token: ${t.type} '${t.value}' at position ${t.pos}`);
    }
  }

  const result = expression();

  if (peek().type !== TokenType.EOF) {
    throw new Error(`Unexpected token after expression: ${peek().type} '${peek().value}' at position ${peek().pos}`);
  }

  return result;
}

function parseTimeLiteralParts(value: string): number[] {
  // Returns raw colon-separated parts as numbers.
  // Interpretation (MM:SS vs HH:MM) is deferred to the evaluator.
  const parts = value.split(":");
  if (parts.length === 2 || parts.length === 3) {
    return parts.map((p) => parseFloat(p));
  }
  throw new Error(`Invalid time literal: ${value}`);
}
