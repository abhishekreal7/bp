import worker from "./.open-next/worker.js";
export {
  DOQueueHandler,
  DOShardedTagCache,
  BucketCachePurge,
} from "./.open-next/worker.js";

// Anonymous, stateless public routes safe for short edge caching with SWR.
// Fresh window (seconds) serves straight from cache; during SWR window, stale
// HTML/JSON is served immediately while refreshing in the background.
const CACHE_RULES = {
  "/": { fresh: 15, swr: 120 },
  "/api/showcase": { fresh: 15, swr: 60 },
  "/pricing": { fresh: 60, swr: 300 },
  "/directory": { fresh: 30, swr: 180 },
  "/hall-of-fame": { fresh: 30, swr: 180 },
  "/founders": { fresh: 30, swr: 180 },
};

const BYPASS_HEADERS = [
  "rsc",
  "next-router-state-tree",
  "next-router-prefetch",
  "next-router-segment-prefetch",
  "next-action",
  "authorization",
];

function cachePolicy(request, url) {
  if (request.method !== "GET") return null;
  if (url.search !== "") return null;
  const rule = CACHE_RULES[url.pathname];
  if (!rule) return null;
  for (const h of BYPASS_HEADERS) {
    if (request.headers.get(h)) return null;
  }
  return rule;
}

function makeClientResponse(source, cacheState, ageSec, rule) {
  const headers = new Headers(source.headers);
  headers.delete("x-cached-at");
  headers.set("X-Edge-Cache", cacheState);
  headers.set("Age", String(Math.max(0, Math.round(ageSec))));
  headers.set(
    "Cache-Control",
    `public, max-age=0, s-maxage=${rule.fresh}, stale-while-revalidate=${rule.swr}`,
  );
  return new Response(source.body, {
    status: source.status,
    statusText: source.statusText,
    headers,
  });
}

function makeStorableResponse(source, rule) {
  const headers = new Headers(source.headers);
  // Next.js sets Vary for RSC/router headers; Cloudflare's Cache API skips
  // lookups when Vary has non-Accept-Encoding values. We already bypass all
  // RSC/router requests above, so store with Vary: Accept-Encoding.
  headers.set("Vary", "Accept-Encoding");
  headers.set("X-Cached-At", String(Date.now()));
  headers.set("Cache-Control", `public, max-age=${rule.fresh + rule.swr}`);
  return new Response(source.body, {
    status: source.status,
    statusText: source.statusText,
    headers,
  });
}

function isCacheable(response) {
  return (
    response &&
    response.status === 200 &&
    !response.headers.has("set-cookie")
  );
}

const INVALIDATE_ROUTES = {
  "/api/track": ["/", "/api/showcase", "/directory", "/hall-of-fame"],
  "/api/reviews": ["/", "/api/showcase"],
  "/api/bids": ["/", "/api/showcase", "/directory", "/hall-of-fame"],
  "/api/dodo": ["/", "/api/showcase", "/directory", "/hall-of-fame"],
  "/api/whop": ["/", "/api/showcase", "/directory", "/hall-of-fame"],
  "/api/free-badge": ["/", "/api/showcase", "/directory", "/hall-of-fame"],
  "/api/showcase/view": ["/", "/api/showcase"],
  "/api/studio": ["/", "/api/showcase", "/directory", "/hall-of-fame"],
  "/manage": ["/", "/api/showcase", "/directory", "/hall-of-fame"],
};

function isMutatingMethod(method) {
  return (
    method === "POST" ||
    method === "PUT" ||
    method === "PATCH" ||
    method === "DELETE"
  );
}

function cacheKeyFor(origin, pathname, env) {
  const versionId = env?.CF_VERSION_METADATA?.id || "";
  const keyUrl = versionId
    ? `${origin}${pathname}?__v=${encodeURIComponent(versionId)}`
    : origin + pathname;
  return new Request(keyUrl, { method: "GET" });
}

async function purgeRoutes(origin, paths, env) {
  try {
    const cache = caches.default;
    await Promise.all(
      paths.map((path) =>
        cache.delete(cacheKeyFor(origin, path, env)).catch(() => false),
      ),
    );
  } catch {
    // Ignore cache purge failures.
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const rule = cachePolicy(request, url);
    if (!rule) {
      const res = await worker.fetch(request, env, ctx);
      const toPurge = INVALIDATE_ROUTES[url.pathname];
      if (toPurge && isMutatingMethod(request.method) && res.status < 400) {
        // Wait for purge so an immediate browser refresh sees fresh data.
        await purgeRoutes(url.origin, toPurge, env);
      }
      return res;
    }

    let cache;
    let cacheKey;
    try {
      cache = caches.default;
      cacheKey = cacheKeyFor(url.origin, url.pathname, env);
      const cached = await cache.match(cacheKey);
      if (cached) {
        const cachedAt = Number(cached.headers.get("x-cached-at") || 0);
        const ageSec = cachedAt ? (Date.now() - cachedAt) / 1000 : 0;
        if (cachedAt && ageSec < rule.fresh) {
          return makeClientResponse(cached, "HIT", ageSec, rule);
        }
        if (cachedAt && ageSec < rule.fresh + rule.swr) {
          const refreshReq = new Request(url.href, {
            method: "GET",
            headers: {
              accept: request.headers.get("accept") || "*/*",
              "user-agent": request.headers.get("user-agent") || "bidapest-swr",
            },
          });
          ctx.waitUntil(
            worker
              .fetch(refreshReq, env, ctx)
              .then(async (freshRes) => {
                if (isCacheable(freshRes)) {
                  await cache.put(cacheKey, makeStorableResponse(freshRes, rule));
                }
              })
              .catch(() => {}),
          );
          return makeClientResponse(cached, "STALE", ageSec, rule);
        }
      }
    } catch {
      return worker.fetch(request, env, ctx);
    }

    const res = await worker.fetch(request, env, ctx);
    if (!isCacheable(res)) {
      return res;
    }

    try {
      const toStore = makeStorableResponse(res.clone(), rule);
      ctx.waitUntil(cache.put(cacheKey, toStore).catch(() => {}));
    } catch {
      // Ignore cache write errors and return the origin response.
    }
    return makeClientResponse(res, "MISS", 0, rule);
  },
};
