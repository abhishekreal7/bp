import postgres from "postgres";

export const local = !process.env.DATABASE_URL;
const globalDB = globalThis as typeof globalThis & { slotSQL?: postgres.Sql };
export const db = (globalDB.slotSQL ??= postgres(
  process.env.DATABASE_URL ||
    "postgres://slotbid:slotbid@127.0.0.1:55439/slotbid",
  { max: 20, idle_timeout: 20, prepare: false, onnotice: () => {} },
));

export type Tx = postgres.TransactionSql;
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function requireThat(
  condition: unknown,
  message: string,
  status = 400,
): asserts condition {
  if (!condition) throw new Problem(message, status);
}
export const base = () => process.env.APP_URL || "http://localhost:3000";
export const sandboxId = "00000000-0000-4000-8000-000000000001";
