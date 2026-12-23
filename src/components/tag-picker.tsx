"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";
import { splitTags } from "@/lib/shared";
import "./tag-picker.css";

const defaults = ["AI", "Analytics", "Design", "Developer tools", "Marketing", "Mobile",
  "Newsletter", "No-code", "Productivity", "SaaS", "Social", "Web"];

export function TagPicker({ value, onChange, options = [] }: {
  value: string; onChange: (value: string) => void; options?: string[];
}) {
  const [draft, setDraft] = useState<string[] | null>(null);
  const [input, setInput] = useState("");
  const custom = input.trim();
  const canAdd = custom && !custom.includes(",") && draft && draft.length < 3 &&
    !draft.some(tag => tag.toLowerCase() === custom.toLowerCase());
  function add() {
    if (canAdd && draft) {
      setDraft([...draft, custom]);
      setInput("");
    }
  }
  return (
    <>
      <button type="button" className="tagTrigger" aria-haspopup="dialog"
        aria-label={"Product tags, " + (value || "choose up to 3")}
        onClick={() => { setDraft(splitTags(value)); setInput(""); }}>
        <span>{value || "Tags (up to 3)"}</span><ChevronDown size={16} />
      </button>
      {draft && createPortal(
        <dialog className="productTagPicker" aria-label="Product tags"
          ref={el => { if (el && !el.open) el.showModal(); }}
          onCancel={() => setDraft(null)}>
          <div className="tagHeading">
            <strong>Product tags</strong>
            <button type="button" aria-label="Cancel" onClick={() => setDraft(null)}><X size={20} /></button>
          </div>
          <p>Choose up to 3 tags to help people find your product.</p>
          <div className="tagChoices">
            {[...new Set([...options, ...defaults, ...draft])].sort().map(tag => {
              const selected = draft.includes(tag);
              return <button type="button" key={tag} aria-pressed={selected}
                disabled={!selected && (draft.length >= 3 || draft.some(t => t.toLowerCase() === tag.toLowerCase()))}
                onClick={() => setDraft(selected ? draft.filter(t => t !== tag) : [...draft, tag])}>
                {selected && <Check size={14} />}{tag}
              </button>;
            })}
          </div>
          <div className="tagCustom">
            <input aria-label="Custom tag" maxLength={40} placeholder="Add a custom tag"
              disabled={draft.length >= 3} value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
              }} />
            <button type="button" disabled={!canAdd} onClick={add}>Add</button>
          </div>
          <div className="tagHeading">
            <span aria-live="polite">{draft.length} / 3 selected</span>
            <button className="tagDone" type="button" onClick={() => {
              onChange((canAdd ? [...draft, custom] : draft).join(", "));
              setDraft(null);
            }}>Done</button>
          </div>
        </dialog>, document.body)}
    </>
  );
}
