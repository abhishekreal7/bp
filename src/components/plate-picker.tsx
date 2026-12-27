"use client";

import { useState } from "react";
import {
  PLATE_STYLES,
  isValidPlateStyle,
  plateCornerImages,
  type PlateStyleId,
} from "@/lib/plate-styles";

export function PlatePicker({ initial }: { initial?: string | null }) {
  const [selected, setSelected] = useState<PlateStyleId>(
    isValidPlateStyle(initial) ? initial : "classic",
  );

  return (
    <fieldset
      style={{
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        padding: 14,
        margin: 0,
        display: "grid",
        gap: 10,
      }}
    >
      <legend
        style={{
          padding: "0 6px",
          fontSize: 13.5,
          fontWeight: 600,
          color: "#0f172a",
        }}
      >
        Engraved silver plate (ranks #5+)
      </legend>
      <input type="hidden" name="plateStyle" value={selected} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 10,
        }}
      >
        {PLATE_STYLES.map((style) => {
          const active = selected === style.id;
          return (
            <button
              key={style.id}
              type="button"
              onClick={() => setSelected(style.id)}
              aria-pressed={active}
              style={{
                textAlign: "left",
                padding: 8,
                borderRadius: 12,
                border: active ? "2px solid #2563eb" : "1px solid #d5dbe6",
                background: active ? "#f5f9ff" : "#ffffff",
                cursor: "pointer",
                display: "grid",
                gap: 6,
              }}
            >
              <div
                style={{
                  position: "relative",
                  height: 46,
                  borderRadius: 11,
                  border: "1px solid #a7b4c8",
                  background:
                    "linear-gradient(110deg, #f9fbfe 0%, #ffffff 38%, #ffffff 72%, #f2f6fb 100%)",
                  boxShadow:
                    "inset 0 0 0 2px #ffffff, inset 0 0 0 3px #d2dbe8, 0 2px 6px rgba(30,58,138,0.06)",
                  overflow: "hidden",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundRepeat: "no-repeat",
                    backgroundSize: `${Math.round(style.size * 0.72)}px ${Math.round(style.size * 0.72)}px`,
                    backgroundPosition:
                      "top left, top right, bottom left, bottom right",
                    backgroundImage: plateCornerImages(style),
                  }}
                />
              </div>
              <span
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: active ? "#1d4ed8" : "#0f172a",
                }}
              >
                {style.label}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
