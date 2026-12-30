declare global {
  interface Env {
    ALERTS_URL?: string;
    ALERTS_KEY?: string;
  }
}

type AlertService = { address: string; key: string };
export type Alert = { nivel: "error" | "info"; titulo: string; detalle?: string; clave?: string };

const LONGEST_ANSWER_MILLISECONDS = 10_000;

export const findAlertService = ({ ALERTS_URL, ALERTS_KEY }: Env): AlertService | null => (ALERTS_URL && ALERTS_KEY ? { address: ALERTS_URL, key: ALERTS_KEY } : null);

export async function sendAlert({ address, key }: AlertService, alert: Alert): Promise<{ failure: string | null }> {
  try {
    const { ok, status } = await fetch(address, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(alert),
      redirect: "manual",
      signal: AbortSignal.timeout(LONGEST_ANSWER_MILLISECONDS),
    });
    return { failure: ok ? null : `El servicio de alertas respondió ${status}` };
  } catch {
    return { failure: "No se pudo contactar al servicio de alertas" };
  }
}

export async function alertIfConfigured(env: Env, alert: Alert) {
  const service = findAlertService(env);
  if (!service) return;
  const { failure } = await sendAlert(service, alert);
  if (failure) console.error(`No salió una alerta: ${failure}`);
}

export const alertUnexpectedError = (env: Env, { name }: Error, operation: string) =>
  alertIfConfigured(env, { nivel: "error", titulo: `Error 500 en la API: ${name}`, detalle: operation, clave: `${name}@${operation}` });
