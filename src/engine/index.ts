import { tokenize } from "./tokenizer";
import { parse } from "./parser";
import { evaluate } from "./evaluator";
import { format } from "./formatter";

export function calculate(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";

  const tokens = tokenize(trimmed);
  const ast = parse(tokens);
  const result = evaluate(ast);
  return format(result);
}
