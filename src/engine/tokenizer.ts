import { Token, TokenType } from "./types";
import { isUnitName } from "./units";

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

function resolveDateKeyword(word: string): string | null {
  const now = new Date();
  let d: Date;
  switch (word) {
    case "today":
      d = now;
      break;
    case "tomorrow":
      d = new Date(now);
      d.setDate(d.getDate() + 1);
      break;
    case "yesterday":
      d = new Date(now);
      d.setDate(d.getDate() - 1);
      break;
    default:
      return null;
  }
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;

  while (pos < input.length) {
    // Skip whitespace
    if (/\s/.test(input[pos])) {
      pos++;
      continue;
    }

    // Try date: YYYY-MM-DD (must come before number)
    const dateMatch = input.slice(pos).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (dateMatch) {
      const month = parseInt(dateMatch[2], 10);
      const day = parseInt(dateMatch[3], 10);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        tokens.push({ type: TokenType.DATE_LITERAL, value: dateMatch[0], pos });
        pos += dateMatch[0].length;
        continue;
      }
    }

    // Try time literal: H:MM:SS.fff or M:SS or HH:MM:SS
    const timeMatch = input.slice(pos).match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?/);
    if (timeMatch) {
      tokens.push({ type: TokenType.TIME_LITERAL, value: timeMatch[0], pos });
      pos += timeMatch[0].length;
      continue;
    }

    // Try number
    const numMatch = input.slice(pos).match(/^\d+(\.\d+)?/);
    if (numMatch) {
      tokens.push({ type: TokenType.NUMBER, value: numMatch[0], pos });
      pos += numMatch[0].length;
      continue;
    }

    // Try unit or date keyword (alpha word)
    const wordMatch = input.slice(pos).match(/^[a-zA-Z]+/);
    if (wordMatch) {
      const word = wordMatch[0];
      const dateLiteral = resolveDateKeyword(word.toLowerCase());
      if (dateLiteral) {
        tokens.push({ type: TokenType.DATE_LITERAL, value: dateLiteral, pos });
      } else if (isUnitName(word)) {
        tokens.push({ type: TokenType.UNIT, value: word, pos });
      } else {
        throw new Error(`Unknown unit: ${word}`);
      }
      pos += word.length;
      continue;
    }

    // Single-char operators
    const ch = input[pos];
    switch (ch) {
      case "+": tokens.push({ type: TokenType.PLUS, value: ch, pos }); break;
      case "-": tokens.push({ type: TokenType.MINUS, value: ch, pos }); break;
      case "*": tokens.push({ type: TokenType.STAR, value: ch, pos }); break;
      case "/": tokens.push({ type: TokenType.SLASH, value: ch, pos }); break;
      case "^": tokens.push({ type: TokenType.CARET, value: ch, pos }); break;
      case "(": tokens.push({ type: TokenType.LPAREN, value: ch, pos }); break;
      case ")": tokens.push({ type: TokenType.RPAREN, value: ch, pos }); break;
      default:
        throw new Error(`Unexpected character: '${ch}' at position ${pos}`);
    }
    pos++;
  }

  tokens.push({ type: TokenType.EOF, value: "", pos });
  return tokens;
}
