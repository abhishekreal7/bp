import { identity, studio } from "@/lib/data";
import { handle } from "@/lib/http";
import { db, requireThat } from "@/lib/db";
import { config, domain } from "@/lib/shared";
import { digest } from "@/lib/auction-engine";
import { moderate } from "@/lib/settlement";
import { checkProduct } from "@/lib/dodo";
import { randomBytes } from "node:crypto";
import { z } from "zod";
export const GET = (r: Request) =>
  handle(async () => studio(await identity(r)));
export const POST = (r: Request) =>
  handle(async () => {
    const { org, user, admin } = await identity(r);
    requireThat(admin, "Admin access required", 403);
    const body = await r.json(),
      op = body.op;
    const key = z.uuid().parse(r.headers.get("Idempotency-Key"));
    if (op === "moderate") {
      await moderate(
        org,
        user,
        z.uuid().parse(body.id),
        z.enum(["reject", "approve", "refund", "hide"]).parse(body.action),
        key,
      );
      return {};
    }
    if (op === "verifyDodo" || op === "create") {
      const [account] =
        await db`select external_id,sandbox from organizations where id=${org}`;
      if (!account.sandbox) {
        const minimum = await checkProduct(
          account.external_id,
          op === "create" ? config.parse(body.data).reserve : undefined,
        );
        if (op === "verifyDodo") return { minimum };
      } else if (op === "verifyDodo") return { sandbox: true };
    }
    return db.begin(async (t) => {
      let target = "",
        secret = "";
      switch (op) {
        case "create": {
          const {
            name,
            kind,
            theme,
            accent,
            radius,
            domains,
            reserve,
            increment,
            buy_now,
            soft_close,
            duration,
          } = config.parse(body.data);
          const [s] =
            await t`insert into slots ${t({ org_id: org, name, kind, theme, accent, radius, domains })} returning id`;
          target = s.id;
          await t`insert into auctions(slot_id,reserve,increment,buy_now,soft_close,ends_at) values(${target},${reserve},${increment},${buy_now},${soft_close},now()+${duration}::numeric*interval '1 hour')`;
          break;
        }
        case "rename":
          target = z.string().trim().min(2).max(40).parse(body.name);
          await t`update organizations set name=${target} where id=${org}`;
          break;
        case "block":
        case "unblock":
          target = domain.parse(body.domain);
          if (op === "block")
            await t`insert into moderation_rules(org_id,domain) values(${org},${target}) on conflict do nothing`;
          else
            await t`delete from moderation_rules where org_id=${org} and domain=${target}`;
          break;
        case "key":
          target = z.string().trim().min(1).max(40).parse(body.label);
          secret = "sb_" + randomBytes(28).toString("hex");
          await t`insert into api_keys(org_id,label,digest,suffix) values(${org},${target},${digest(secret)},${secret.slice(-6)})`;
          break;
        case "revoke":
          target = z.uuid().parse(body.id);
          await t`delete from api_keys where org_id=${org} and id=${target}`;
          break;
        case "webhook":
          target = body.url
            ? z.url({ protocol: /^https$/ }).parse(body.url)
            : "";
          secret = target ? randomBytes(32).toString("hex") : "";
          await t`update organizations set endpoint=${target},signing_secret=${secret} where id=${org}`;
          break;
        default:
          requireThat(false, "Unknown action");
      }
      await t`insert into audit_logs(org_id,actor,action,target,key) values(${org},${user},${op},${target},${key})`;
      return { target, secret };
    });
  });
