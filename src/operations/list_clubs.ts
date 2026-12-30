import type { Operation } from "../api";

export const list_clubs: Operation = ({ http, storage }) => http.json(storage.sql.exec("SELECT id, name FROM clubs ORDER BY name").toArray());
