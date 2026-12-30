import { access } from "./access.ts";
import { alerts } from "./alerts.ts";
import { athleteUpdates } from "./athlete_update.ts";
import { athletes } from "./athletes.ts";
import { categories } from "./categories.ts";
import { clubs } from "./clubs.ts";
import { formats } from "./formats.ts";
import { matches } from "./match.ts";
import { medals } from "./medals.ts";
import { registrations } from "./registrations.ts";
import { starting } from "./start.ts";
import { structure } from "./structure.ts";
import { team } from "./team.ts";
import { tournaments } from "./tournaments.ts";
import { validation } from "./validation.ts";
import { weighIns } from "./weigh_in.ts";

export const cases = [...access, ...validation, ...matches, ...starting, ...medals, ...team, ...tournaments, ...structure, ...categories, ...formats, ...clubs, ...athletes, ...athleteUpdates, ...registrations, ...weighIns, ...alerts];
