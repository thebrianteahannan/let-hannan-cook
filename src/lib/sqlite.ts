import { DatabaseSync } from "node:sqlite";

export type RunResult = { lastInsertRowid: number | bigint; changes: number };

export type Statement = {
  get: (...params: unknown[]) => unknown;
  all: (...params: unknown[]) => unknown[];
  run: (...params: unknown[]) => RunResult;
};

export type Db = {
  exec: (sql: string) => void;
  prepare: (sql: string) => Statement;
  transaction: <T>(fn: () => T) => () => T;
};

export function openSqlite(file: string): Db {
  const raw = new DatabaseSync(file);
  raw.exec("PRAGMA busy_timeout = 5000");
  raw.exec("PRAGMA journal_mode = DELETE");
  raw.exec("PRAGMA foreign_keys = ON");
  return {
    exec: (sql) => {
      raw.exec(sql);
    },
    prepare(sql) {
      const stmt = raw.prepare(sql);
      return {
        get: (...params) => stmt.get(...(params as never[])),
        all: (...params) => stmt.all(...(params as never[])) as unknown[],
        run: (...params) => {
          const result = stmt.run(...(params as never[]));
          return {
            lastInsertRowid: result.lastInsertRowid as number | bigint,
            changes: Number(result.changes),
          };
        },
      };
    },
    transaction(fn) {
      return () => {
        raw.exec("BEGIN");
        try {
          const out = fn();
          raw.exec("COMMIT");
          return out;
        } catch (error) {
          raw.exec("ROLLBACK");
          throw error;
        }
      };
    },
  };
}
