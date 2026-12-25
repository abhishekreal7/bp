import postgres from "postgres";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const local = !process.env.DATABASE_URL;
const globalDB = globalThis as typeof globalThis & { slotSQL?: postgres.Sql };
const workerClients = new WeakMap<object, postgres.Sql>();

function sqlClient() {
  const url = process.env.DATABASE_URL ||
    "postgres://slotbid:slotbid@127.0.0.1:55439/slotbid";
  if (process.env.CLOUDFLARE_WORKER !== "1") {
    return (globalDB.slotSQL ??= postgres(url, {
      max: 20, idle_timeout: 20, prepare: false, onnotice: () => {},
    }));
  }

  // Workers sockets belong to the request that opened them.
  const { ctx, env } = getCloudflareContext();
  const hyperdriveUrl = (
    env as { HYPERDRIVE?: { connectionString?: string } } | undefined
  )?.HYPERDRIVE?.connectionString;
  const workerUrl = hyperdriveUrl || url;
  let client = workerClients.get(ctx);
  if (!client) {
    client = postgres(workerUrl, {
      max: 4, max_lifetime: null, prepare: false, onnotice: () => {},
    });
    workerClients.set(ctx, client);
  }
  return client;
}

export const db = new Proxy((() => {}) as unknown as postgres.Sql, {
  apply(_target, _thisArg, args) {
    return Reflect.apply(sqlClient(), undefined, args);
  },
  get(_target, property) {
    return Reflect.get(sqlClient(), property);
  },
});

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
