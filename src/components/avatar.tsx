"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { website } from "@/lib/shared";

export function Avatar({
  product,
}: {
  product?: { name: string | null; logo: string | null; url?: string | null };
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const site = website.safeParse(product?.url);
  const favicon = site.success
    ? "https://www.google.com/s2/favicons?sz=64&domain=" +
      encodeURIComponent(new URL(site.data).hostname)
    : undefined;
  const image = [product?.logo, favicon].find(
    (src): src is string => !!src && !failed.includes(src),
  );
  return image ? (
    <img
      key={image}
      src={image}
      className="productImage"
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailed((previous) => [...previous, image])}
    />
  ) : (
    <span className="placeholder">
      {product?.name?.charAt(0).toUpperCase() || <Plus />}
    </span>
  );
}
