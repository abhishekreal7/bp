import { local, requireThat, sandboxId, type Tx } from "./db";

export function showcaseOwner() {
  // Retain the key used by deployments with an existing workspace and ledger.
  return process.env.SHOWCASE_ORG_ID?.trim() || "bidapest-showcase";
}

export async function lockShowcaseWorkspace(t: Tx): Promise<string> {
  if (local) {
    const [sandbox] = await t<{ id: string }[]>`
      select id from organizations where id=${sandboxId} and sandbox for update
    `;
    requireThat(sandbox, "Initialize the local sandbox first", 503);
    return sandbox.id;
  }

  const owner = showcaseOwner();
  const find = () => t<{ id: string }[]>`
    select id from organizations where external_id=${owner} and not sandbox for update
  `;
  const [existing] = await find();
  if (existing) return existing.id;

  await t`
    insert into organizations(name, external_id)
    values ('Bidapest', ${owner})
    on conflict (external_id) do nothing
  `;
  const [created] = await find();
  requireThat(created, "Publisher workspace is unavailable", 503);
  return created.id;
}
