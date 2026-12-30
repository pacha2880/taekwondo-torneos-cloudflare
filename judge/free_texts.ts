type SentProblem = { type?: unknown; ctx?: { error?: unknown } | null };

const DATE_PROBLEMS = ["date_parsing", "date_from_datetime_parsing", "datetime_parsing", "datetime_from_date_parsing"];
const FREE_TEXT = "texto libre";

function withoutFreeText(problem: SentProblem) {
  if (problem?.type === "json_invalid") return { ...problem, loc: ["body"], ctx: null };
  if (!DATE_PROBLEMS.includes(problem?.type as string) || typeof problem.ctx?.error !== "string") return problem;
  return { ...problem, ctx: { ...problem.ctx, error: FREE_TEXT } };
}

export function withoutFreeTexts(body: unknown) {
  const problems = (body as { detail?: unknown } | null)?.detail;
  return Array.isArray(problems) ? { ...(body as object), detail: problems.map(withoutFreeText) } : body;
}
