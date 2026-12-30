declare global {
  interface Env {
    BREVO_API_KEY?: string;
    MAIL_FROM?: string;
  }
}

type EmailService = { key: string; sender: { email: string; name?: string } };
type Email = { to_email: string; subject: string; body: string };
type Failure = { reason: string; message: string | null; isKeyRejected: boolean; isUnavailable: boolean };

const ADDRESS = "https://api.brevo.com/v3/smtp/email";
const LONGEST_ANSWER_MILLISECONDS = 10_000;
const MOST_CHARACTERS_OF_A_MESSAGE = 300;
const NAME_AND_ADDRESS = /^\s*"?([^"<]*)"?\s*<([^<>]+)>\s*$/;
const ESCAPED: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" };

function readSender(sender: string) {
  const [, name = "", email = sender] = NAME_AND_ADDRESS.exec(sender) ?? [];
  return name.trim() ? { email: email.trim(), name: name.trim() } : { email: email.trim() };
}

export const findEmailService = ({ BREVO_API_KEY, MAIL_FROM }: Env): EmailService | null => (BREVO_API_KEY && MAIL_FROM ? { key: BREVO_API_KEY, sender: readSender(MAIL_FROM) } : null);

const htmlOf = (text: string) => `<p>${text.replace(/[&<>"']/g, (letter) => ESCAPED[letter]!).replaceAll("\n", "<br>\n")}</p>`;

async function readMessage(response: Response, key: string) {
  const answer: unknown = await response.json().catch(() => null);
  const message = typeof answer === "object" && answer !== null && "message" in answer ? answer.message : null;
  return typeof message === "string" ? [...message.replaceAll(key, "[clave oculta]")].slice(0, MOST_CHARACTERS_OF_A_MESSAGE).join("") : "sin detalle";
}

export async function sendEmail({ key, sender }: EmailService, { to_email, subject, body }: Email): Promise<Failure | null> {
  let response: Response;
  try {
    response = await fetch(ADDRESS, {
      method: "POST",
      headers: { "api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ sender, to: [{ email: to_email }], subject, textContent: body, htmlContent: htmlOf(body) }),
      redirect: "manual",
      signal: AbortSignal.timeout(LONGEST_ANSWER_MILLISECONDS),
    });
  } catch {
    return { reason: "No se pudo contactar a Brevo", message: null, isKeyRejected: false, isUnavailable: true };
  }
  const { ok, status } = response;
  if (ok) {
    await response.body?.cancel();
    return null;
  }
  return { reason: `Brevo respondió ${status}`, message: await readMessage(response, key), isKeyRejected: status === 401 || status === 403, isUnavailable: status === 429 || status >= 500 };
}
