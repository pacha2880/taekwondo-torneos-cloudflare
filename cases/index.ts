import { access } from "./access.ts";
import { athleteUpdates } from "./athlete_update.ts";
import { athletes } from "./athletes.ts";
import { categories } from "./categories.ts";
import { clubs } from "./clubs.ts";
import { formats } from "./formats.ts";
import { matches } from "./match.ts";
import { medals } from "./medals.ts";
import { starting } from "./start.ts";
import { structure } from "./structure.ts";
import { team } from "./team.ts";
import { tournaments } from "./tournaments.ts";
import { validation } from "./validation.ts";

export const cases = [...access, ...validation, ...matches, ...starting, ...medals, ...team, ...tournaments, ...structure, ...categories, ...formats, ...clubs, ...athletes, ...athleteUpdates];
