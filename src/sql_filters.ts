type Filter = { condition: string; value: string | number | undefined };

export function whereAll(filters: Filter[]) {
  const sent = filters.flatMap(({ condition, value }) => (value === undefined ? [] : [{ condition, value }]));
  return { where: sent.length ? `WHERE ${sent.map(({ condition }) => condition).join(" AND ")}` : "", values: sent.map(({ value }) => value) };
}
