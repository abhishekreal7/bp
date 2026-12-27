"use client";

import { useState } from "react";

export type PlateStyleId = "default" | "silver-classic";

const PEARL_STYLE: React.CSSProperties = {
  height: 44,
  borderRadius: 10,
  border: "1px solid #737e90",
  background: "linear-gradient(105deg, #f3f5f8, #ffffff 18%, #ffffff 74%, #f5f7fa)",
  boxShadow: "inset 0 0 0 2px #fefeff, inset 0 0 0 3px #bec5cf",
};

const CLASSIC_STYLE: React.CSSProperties = {
  height: 44,
  borderRadius: 10,
  border: "1px solid #6b7688",
  background:
    "linear-gradient(105deg, #d7dce4 0%, #eef1f5 20%, #e1e6ed 44%, #f7f9fc 66%, #d5dce6 100%)",
  boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.8), inset 0 0 0 3px #a0aab9",
  position: "relative",
  overflow: "hidden",
};

const OPTIONS: Array<{ id: PlateStyleId; label: string; desc: string }> = [
  { id: "default", label: "Pearl Silver", desc: "Bright white-silver plate (default)" },
  { id: "silver-classic", label: "Silver Classic", desc: "Brushed steel with engraved corners" },
];

export function PlatePicker({ initial }: { initial?: string | null }) {
  const [selected, setSelected] = useState<PlateStyleId>(
    initial === "silver-classic" ? "silver-classic" : "default",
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
        Plate style (ranks #5+)
      </legend>
      <input type="hidden" name="plateStyle" value={selected} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 10,
        }}
      >
        {OPTIONS.map((opt) => {
          const active = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelected(opt.id)}
              aria-pressed={active}
              style={{
                textAlign: "left",
                padding: 10,
                borderRadius: 11,
                border: active ? "2px solid #2563eb" : "1px solid #d5dbe6",
                background: active ? "#f5f9ff" : "#ffffff",
                cursor: "pointer",
                display: "grid",
                gap: 7,
              }}
            >
              <div style={opt.id === "silver-classic" ? CLASSIC_STYLE : PEARL_STYLE}>
                {opt.id === "silver-classic" && (
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 0,
                      backgroundRepeat: "no-repeat",
                      backgroundSize: "24px 24px",
                      backgroundPosition: "top left, top right, bottom left, bottom right",
                      backgroundImage:
                        `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cpath d='M1 14C1 5 5 1 14 1C9 3 6 5 5 9C9 6 12 4 17 3C11 7 7 11 3 17C2 12 3 8 6 5C3 7 2 10 1 14Z' fill='%238c96a8' opacity='.75'/%3E%3Cpath d='M3 3Q9 2 11 5Q7 5 5 11Q2 9 3 3Z' fill='%23ffffff' opacity='.85'/%3E%3C/svg%3E"),` +
                        `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cg transform='matrix(-1 0 0 1 24 0)'%3E%3Cpath d='M1 14C1 5 5 1 14 1C9 3 6 5 5 9C9 6 12 4 17 3C11 7 7 11 3 17C2 12 3 8 6 5C3 7 2 10 1 14Z' fill='%238c96a8' opacity='.75'/%3E%3Cpath d='M3 3Q9 2 11 5Q7 5 5 11Q2 9 3 3Z' fill='%23ffffff' opacity='.85'/%3E%3C/g%3E%3C/svg%3E"),` +
                        `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cg transform='matrix(1 0 0 -1 0 24)'%3E%3Cpath d='M1 14C1 5 5 1 14 1C9 3 6 5 5 9C9 6 12 4 17 3C11 7 7 11 3 17C2 12 3 8 6 5C3 7 2 10 1 14Z' fill='%238c96a8' opacity='.75'/%3E%3Cpath d='M3 3Q9 2 11 5Q7 5 5 11Q2 9 3 3Z' fill='%23ffffff' opacity='.85'/%3E%3C/g%3E%3C/svg%3E"),` +
                        `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cg transform='matrix(-1 0 0 -1 24 24)'%3E%3Cpath d='M1 14C1 5 5 1 14 1C9 3 6 5 5 9C9 6 12 4 17 3C11 7 7 11 3 17C2 12 3 8 6 5C3 7 2 10 1 14Z' fill='%238c96a8' opacity='.75'/%3E%3Cpath d='M3 3Q9 2 11 5Q7 5 5 11Q2 9 3 3Z' fill='%23ffffff' opacity='.85'/%3E%3C/g%3E%3C/svg%3E")`,
                    }}
                  />
                )}
              </div>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: "#0f172a" }}>
                {opt.label}
              </span>
              <span style={{ fontSize: 12, color: "#64748b", lineHeight: 1.3 }}>
                {opt.desc}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
