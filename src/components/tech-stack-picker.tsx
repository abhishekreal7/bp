"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { TechIcon } from "@/components/tech-icon";
import {
  MAX_TECH_LENGTH,
  MAX_TECH_STACK,
  TECH_SUGGESTIONS,
  parseTechStack,
} from "@/lib/tech-stack";

export function TechStackPicker({
  name = "techStack",
  initial = "",
}: {
  name?: string;
  initial?: string | null;
}) {
  const [selected, setSelected] = useState<string[]>(() =>
    parseTechStack(initial),
  );
  const [input, setInput] = useState("");

  const addItem = (raw: string) => {
    const cleaned = raw.replace(/[\r\n,]/g, "").trim().slice(0, MAX_TECH_LENGTH);
    if (!cleaned || selected.length >= MAX_TECH_STACK) return;
    if (selected.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      return;
    }
    setSelected((cur) => [...cur, cleaned]);
    setInput("");
  };

  const removeItem = (target: string) => {
    setSelected((cur) => cur.filter((item) => item !== target));
  };

  const atLimit = selected.length >= MAX_TECH_STACK;
  const available = TECH_SUGGESTIONS.filter(
    (s) => !selected.some((item) => item.toLowerCase() === s.toLowerCase()),
  ).slice(0, 12);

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
          Tech stack (optional)
        </legend>
        <span style={{ fontSize: 12, color: "var(--gray, #64748b)" }}>
          {selected.length} / {MAX_TECH_STACK}
        </span>
      </div>
      <input type="hidden" name={name} value={selected.join(", ")} />

      {selected.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {selected.map((tech) => (
            <span
              key={tech}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 6px 4px 10px",
                borderRadius: 999,
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                fontSize: 12.5,
                fontWeight: 550,
                color: "#0f172a",
              }}
            >
              <TechIcon name={tech} size={14} />
              {tech}
              <button
                type="button"
                aria-label={`Remove ${tech}`}
                onClick={() => removeItem(tech)}
                style={{
                  display: "grid",
                  placeItems: "center",
                  width: 18,
                  height: 18,
                  padding: 0,
                  border: 0,
                  borderRadius: "50%",
                  background: "transparent",
                  color: "#64748b",
                  cursor: "pointer",
                }}
              >
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 6 }}>
        <input
          type="text"
          maxLength={MAX_TECH_LENGTH}
          disabled={atLimit}
          placeholder={
            atLimit
              ? `Maximum ${MAX_TECH_STACK} selected`
              : "Add a tool (e.g. Next.js, Supabase)"
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addItem(input);
            }
          }}
          style={{ marginTop: 0, flex: 1, minWidth: 0 }}
        />
        <button
          type="button"
          className="btn"
          disabled={atLimit || !input.trim()}
          onClick={() => addItem(input)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            minHeight: 0,
            padding: "0 12px",
            fontSize: 13,
          }}
        >
          <Plus size={14} aria-hidden="true" />
          Add
        </button>
      </div>

      {!atLimit && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {available.map((tech) => (
            <button
              key={tech}
              type="button"
              onClick={() => addItem(tech)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "3px 9px",
                borderRadius: 999,
                border: "1px solid #e2e8f0",
                background: "#ffffff",
                color: "#475569",
                fontSize: 11.5,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              <TechIcon name={tech} size={12} />
              {tech}
            </button>
          ))}
        </div>
      )}

      <small style={{ color: "var(--gray, #64748b)", fontSize: 12, margin: 0 }}>
        Shown in a clean &ldquo;Built with&rdquo; bar on your product page.
      </small>
    </fieldset>
  );
}
