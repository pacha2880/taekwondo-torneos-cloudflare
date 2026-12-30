import { access } from "./access.ts";
import { matches } from "./match.ts";
import { medals } from "./medals.ts";
import { starting } from "./start.ts";
import { team } from "./team.ts";
import { validation } from "./validation.ts";

export const cases = [...access, ...validation, ...matches, ...starting, ...medals, ...team];
