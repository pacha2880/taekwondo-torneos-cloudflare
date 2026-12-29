export { Database } from "./database";

export const DATABASE_NAME = "main";

export default {
  fetch: (request, env) => env.DATABASE.getByName(DATABASE_NAME).fetch(request),
} satisfies ExportedHandler<Env>;
