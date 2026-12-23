"use client";

import { useState } from "react";
import { Check, Shuffle } from "lucide-react";
import {
  BANNER_STYLES,
  isValidBannerStyle,
  randomBannerStyle,
  type BannerStyleId,
  type BannerStyleOption,
} from "@/lib/banner-styles";

function patternStyle(style: BannerStyleOption) {
  if (style.pattern === "dots") {
    return {
      backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
      backgroundSize: "10px 10px",
    };
  }
  if (style.pattern === "grid") {
    return {
      backgroundImage:
        "linear-gradient(to right, rgba(148, 163, 184, 0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.18) 1px, transparent 1px)",
      backgroundSize: "12px 12px",
    };
  }
  if (style.pattern === "linen") {
    return {
      backgroundImage:
        "repeating-linear-gradient(-45deg, rgba(100, 116, 139, 0.07) 0, rgba(100, 116, 139, 0.07) 1px, transparent 1px, transparent 6px)",
    };
  }
  return {};
}

export function BannerPicker({
  name = "bannerStyle",
  initial = "default",
  value,
  onChange,
}: {
  name?: string;
  initial?: string | null;
  value?: string;
  onChange?: (next: BannerStyleId) => void;
}) {
  const [internal, setInternal] = useState<BannerStyleId>(
    isValidBannerStyle(initial) ? initial : "default",
  );
  const selected: BannerStyleId =
    value !== undefined && isValidBannerStyle(value) ? value : internal;

  const update = (next: BannerStyleId) => {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  };

  return (
    <fieldset
      style={{
        border: 0,
        margin: 0,
        padding: 0,
        display: "grid",
        gap: 8,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <legend style={{ fontSize: 13, fontWeight: 600, padding: 0 }}>
          Listing banner (ranks #5+)
        </legend>
        <button
          type="button"
          className="btn"
          onClick={() => update(randomBannerStyle(selected))}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "4px 10px",
            minHeight: 0,
            fontSize: 12,
          }}
        >
          <Shuffle size={13} aria-hidden="true" />
          Shuffle
        </button>
      </div>
      <input type="hidden" name={name} value={selected} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(112px, 1fr))",
          gap: 7,
        }}
      >
        {BANNER_STYLES.map((style) => {
          const active = selected === style.id;
          return (
            <button
              key={style.id}
              type="button"
              aria-pressed={active}
              onClick={() => update(style.id)}
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 6,
                height: 36,
                padding: "0 9px",
                borderRadius: 9,
                border: active
                  ? "1.5px solid #2563eb"
                  : `1px solid ${style.border}`,
                background: style.swatch,
                ...patternStyle(style),
                color: "#0f172a",
                fontSize: 12,
                fontWeight: active ? 650 : 500,
                cursor: "pointer",
                textAlign: "left",
                boxShadow: active ? "0 0 0 2px rgba(37,99,235,0.14)" : undefined,
              }}
            >
              <span>{style.label}</span>
              {active && (
                <Check
                  size={13}
                  aria-hidden="true"
                  style={{ color: "#2563eb", flex: "none" }}
                />
              )}
            </button>
          );
        })}
      </div>
      <small style={{ color: "var(--gray, #64748b)", fontSize: 12, margin: 0 }}>
        Subtle backdrop shown on ranks #5+ and your product page. Ranks #1–#4
        automatically keep their exclusive metallic tiers.
      </small>
    </fieldset>
  );
}
