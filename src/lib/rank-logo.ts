import { get } from "node:https";
import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";

// Only download a bounded raster from the validated address. Never follow redirects.
export async function rankLogo(value: string | null) {
  // Use the rank card's initials fallback where the native renderer is unavailable.
  if (!value || process.env.CLOUDFLARE_WORKER === "1") return;
  try {
    const { default: sharp } = await import("sharp");
    const url = new URL(value);
    if (url.protocol !== "https:" || url.port || url.username || url.password)
      return;
    const signal = AbortSignal.timeout(2500);
    const { address } = await lookup(url.hostname, { family: 4 });
    if (ipaddr.parse(address).range() !== "unicast") return;
    const bytes = await new Promise<Buffer>((resolve, reject) => {
      get(
        {
          hostname: address,
          servername: url.hostname,
          headers: { Host: url.hostname },
          path: url.pathname + url.search,
          signal,
          agent: false,
        },
        (res) => {
          const chunks: Buffer[] = [];
          let size = 0;
          res.on("error", reject);
          if (res.statusCode !== 200) {
            res.destroy();
            reject();
            return;
          }
          res.on("data", (chunk: Buffer) => {
            size += chunk.length;
            if (size > 1024 * 1024) {
              res.destroy();
              reject();
              return;
            }
            chunks.push(chunk);
          });
          res.on("end", () => resolve(Buffer.concat(chunks)));
        },
      ).on("error", reject);
    });
    if (!(
      bytes.toString("hex", 0, 8) === "89504e470d0a1a0a" ||
      bytes.toString("hex", 0, 3) === "ffd8ff" ||
      bytes.toString("ascii", 8, 12) === "WEBP"
    ))
      return;
    const png = await sharp(bytes, { limitInputPixels: 4096000 })
      .resize(112, 112, { fit: "contain", background: "#ffffff" })
      .png()
      .toBuffer();
    return "data:image/png;base64," + png.toString("base64");
  } catch {
    return;
  }
}
