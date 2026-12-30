import type { Game, Row, TableChanges } from "./games";
import { firstDifference as differenceBetween } from "./differences";
import { isExpectedValue, storedValue } from "./passwords";

type Tables = Map<string, Map<string, Row>>;

const PLACES_OF_THE_DRAW = ["athlete_red_id", "athlete_blue_id", "winner_id"];
const COLUMN_WITH_JSON = "previous";

const isSameJson = (expected: SqlStorageValue, received: SqlStorageValue) => typeof expected === "string" && typeof received === "string" && differenceBetween(JSON.parse(expected), JSON.parse(received)) === null;

const quoted = (values: readonly unknown[]) => values.map(() => "?").join(", ");

export class ExpectedTables {
  readonly columns: Record<string, string[]>;
  readonly rows: Tables = new Map();

  constructor(game: Game) {
    this.columns = Object.fromEntries(Object.entries(game.tables).map(([name, { columns }]) => [name, columns]));
    for (const [name, { rows }] of Object.entries(game.tables)) this.rows.set(name, new Map(rows.map((row) => [this.#key(name, row), row])));
  }

  #key(table: string, row: Row) {
    return String(this.columns[table]![0] === "id" ? row[0] : row.join("/"));
  }

  apply({ saved = {}, deleted = {} }: TableChanges) {
    for (const [name, ids] of Object.entries(deleted)) for (const id of ids) this.rows.get(name)!.delete(Array.isArray(id) ? id.join("/") : String(id));
    for (const [name, rows] of Object.entries(saved)) for (const row of rows) this.rows.get(name)!.set(this.#key(name, row), row);
  }

  #isExpected(table: string, column: string, expected: SqlStorageValue, received: SqlStorageValue, isDrawn: boolean) {
    if (isDrawn && table === "matches" && PLACES_OF_THE_DRAW.includes(column)) return (expected === null) === (received === null);
    return isExpectedValue(expected, received) || (column === COLUMN_WITH_JSON && isSameJson(expected, received));
  }

  firstDifference(sql: SqlStorage, ignored: string[] = [], drawnBracketId: number | null = null): string | null {
    for (const [name, expected] of this.rows) {
      if (ignored.includes(name)) continue;
      const received = new Map([...sql.exec(`SELECT ${this.columns[name]!.join(", ")} FROM ${name}`).raw()].map((row) => [this.#key(name, row), row]));
      for (const key of new Set([...expected.keys(), ...received.keys()])) {
        const [left, right] = [expected.get(key), received.get(key)];
        if (!left) return `tabla ${name}: sobra la fila ${key} ${JSON.stringify(right)}`;
        if (!right) return `tabla ${name}: falta la fila ${key} ${JSON.stringify(left)}`;
        const isDrawn = drawnBracketId !== null && left[this.columns[name]!.indexOf("bracket_id")] === drawnBracketId;
        const column = left.findIndex((value, position) => !this.#isExpected(name, this.columns[name]![position]!, value, right[position]!, isDrawn));
        if (column >= 0)
          return `tabla ${name}, fila ${key}, columna ${this.columns[name]![column]}: se esperaba ${JSON.stringify(left[column])} y quedó ${JSON.stringify(right[column])}`;
      }
    }
    return null;
  }

  write(sql: SqlStorage, { saved = {}, deleted = {} }: TableChanges) {
    sql.exec("PRAGMA defer_foreign_keys = ON");
    for (const [name, ids] of Object.entries(deleted)) for (const id of ids) sql.exec(`DELETE FROM ${name} WHERE ${Array.isArray(id) ? this.columns[name]!.map((column) => `${column} = ?`).join(" AND ") : "id = ?"}`, ...[id].flat());
    for (const [name, rows] of Object.entries(saved)) {
      const columns = this.columns[name]!;
      const target = columns[0] === "id" ? `ON CONFLICT (id) DO UPDATE SET ${columns.slice(1).map((column) => `${column} = excluded.${column}`).join(", ")}` : "";
      for (const row of rows) sql.exec(`INSERT INTO ${name} (${columns.join(", ")}) VALUES (${quoted(row)}) ${target}`, ...row.map(storedValue));
    }
  }

  skipIdsUsedOffRecord(sql: SqlStorage, { saved = {} }: TableChanges) {
    for (const [name, rows] of Object.entries(saved)) {
      if (this.columns[name]![0] !== "id") continue;
      const created = rows.map(([id]) => id as number).filter((id) => !this.rows.get(name)!.has(String(id)));
      if (created.length) sql.exec("UPDATE sqlite_sequence SET seq = max(seq, ?) WHERE name = ?", Math.min(...created) - 1, name);
    }
  }

  overwrite(storage: DurableObjectStorage, names = [...this.rows.keys()]) {
    storage.transactionSync(() => {
      const { sql } = storage;
      sql.exec("PRAGMA defer_foreign_keys = ON");
      for (const name of names) sql.exec(`DELETE FROM ${name}`);
      this.write(sql, { saved: Object.fromEntries(names.map((name) => [name, [...this.rows.get(name)!.values()]])) });
    });
  }
}
