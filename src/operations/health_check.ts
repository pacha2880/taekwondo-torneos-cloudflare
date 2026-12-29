import type { Operation } from "../api";

export const health_check: Operation = ({ http, storage }) => {
  storage.sql.exec("SELECT 1 FROM tournaments LIMIT 1");
  return http.json({ status: "ok" });
};
