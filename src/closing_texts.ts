import { categoryName } from "./category_name";

export type ClosingTournament = { id: number; name: string; date: string; location: string };
export type Enrolled = Parameters<typeof categoryName>[0] & { athlete_name: string };
export type Family = { id: number; email: string; name: string | null; is_active: number; enrolled: Enrolled[] };

const shownDay = (date: string) => date.split("-").reverse().join("/");

const describeTournament = ({ name, date, location }: ClosingTournament) => `Torneo: ${name}\nFecha: ${shownDay(date)}\nLugar: ${location}`;

const describeEnrolled = (enrolled: Enrolled[]) =>
  enrolled.map(({ athlete_name, ...category }) => `- ${athlete_name}: ${categoryName(category)} (${category.discipline === "POOMSAE" ? "Poomsae" : "Combate"})`).join("\n");

export const writeToFamily = (tournament: ClosingTournament, { name, enrolled }: Family) => ({
  subject: `Inscritos en ${tournament.name}`,
  body: [
    name ? `Hola ${name},` : "Hola,",
    "Se cerraron las inscripciones. Estos son tus atletas inscritos:",
    describeTournament(tournament),
    describeEnrolled(enrolled),
    "Si algo no coincide, comunícate con el organizador.",
  ].join("\n\n"),
});

export const writeToOrganizer = (tournament: ClosingTournament, families: Family[]) => ({
  subject: `Copia de los inscritos: ${tournament.name}`,
  body: ["Se cerraron las inscripciones.", describeTournament(tournament), ...families.map(({ name, email, enrolled }) => `${name || "Sin nombre"} <${email}>\n${describeEnrolled(enrolled)}`)].join("\n\n"),
});
