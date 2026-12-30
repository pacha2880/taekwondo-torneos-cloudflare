const LONGEST_ANSWER_MILLISECONDS = 10_000;
const MINUTES_BEFORE_REPEATING_A_RELEASE = 30 * 24 * 60;

export async function announceRelease({ ALERTS_URL, ALERTS_KEY, GITHUB_SHA }) {
  const title = `Versión ${GITHUB_SHA.slice(0, 7)} en marcha`;
  try {
    const { ok, status } = await fetch(ALERTS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${ALERTS_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ nivel: "info", titulo: title, clave: title, cada_minutos: MINUTES_BEFORE_REPEATING_A_RELEASE }),
      redirect: "manual",
      signal: AbortSignal.timeout(LONGEST_ANSWER_MILLISECONDS),
    });
    return ok ? `::notice::Salió la alerta «${title}»` : `::warning::No salió la alerta de la versión: el servicio respondió ${status}`;
  } catch (error) {
    return `::warning::No salió la alerta de la versión: no se pudo contactar al servicio (${error.name})`;
  }
}
