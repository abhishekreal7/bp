"use client";
import { useState, type ComponentProps } from "react";
import { Checkout } from "@/components/widget";
import { minimum, money, type Auction } from "@/lib/shared";
export default function Reclaim({
  auction,
  product,
}: {
  auction: Auction;
  product: ComponentProps<typeof Checkout>["prefill"];
}) {
  const [open, set] = useState(true);
  return (
    <>
      <button className="btn primary" onClick={() => set(true)}>
        Reclaim #1 for {money(minimum(auction))} →
      </button>
      {open && (
        <Checkout
          a={auction}
          startingBid={minimum(auction)}
          prefill={product}
          buy={false}
          close={() => set(false)}
          refresh={() => location.reload()}
        />
      )}
    </>
  );
}
