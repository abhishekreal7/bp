"use client";
import * as D from "@radix-ui/react-dialog";
import { Slot } from "@radix-ui/react-slot";
import { motion, AnimatePresence } from "framer-motion";
import {
  useEffect,
  useState,
  useRef,
  type ReactNode,
  type ComponentProps,
} from "react";
import {
  X,
  Copy,
  Check,
  Layers,
  Mail,
  BriefcaseBusiness,
  Mic2,
  Globe,
  Pin,
  Orbit,
} from "lucide-react";
import { kinds } from "@/lib/shared";
import { BidapestMark } from "./bidapest-mark";
export function Button({
  asChild,
  className = "",
  ...props
}: ComponentProps<"button"> & { asChild?: boolean }) {
  const Tag = asChild ? Slot : "button";
  return <Tag className={"btn " + className} {...props} />;
}
export function Modal({
  title,
  close,
  children,
  wide = false,
  light = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
  light?: boolean;
}) {
  return (
    <D.Root open onOpenChange={(v) => !v && close()}>
      <D.Portal>
        <D.Overlay className="shade" />
        <D.Content
          aria-describedby={undefined}
          className={["dialog", wide && "wide", light && "theme1 whiteClaim"]
            .filter(Boolean)
            .join(" ")}
          asChild
        >
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", damping: 27, stiffness: 360 }}
          >
            <div className="flex items-center justify-between mb-5">
              <D.Title>{title}</D.Title>
              <D.Close className="icon" aria-label="Close">
                <X />
              </D.Close>
            </div>
            {children}
          </motion.div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
export function CopyText({ value }: { value: string }) {
  const [done, set] = useState(false);
  return (
    <div className="code">
      <code>{value}</code>
      <button
        className="icon"
        title="Copy to clipboard"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          set(true);
          setTimeout(() => set(false), 1600);
        }}
      >
        {done ? <Check /> : <Copy />}
      </button>
    </div>
  );
}
export function Tick({ value }: { value: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        className="inline-block"
        key={value}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -5 }}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}
export function Logo() {
  return (
    <div className="logo">
      <BidapestMark />
      Bidapest
    </div>
  );
}
export function Tile({ kind }: { kind: string }) {
  const i = Math.max(
      0,
      kinds.findIndex((k) => k === kind),
    ),
    Icon = [Layers, Mail, BriefcaseBusiness, Mic2][i];
  return (
    <span className={"tile t" + i}>
      <Icon />
    </span>
  );
}
export function Brand({ name }: { name: string }) {
  const logo: Record<string, ReactNode> = {
    Linear: (
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="11" fill="#7478fa" />
        <path
          stroke="#15151a"
          strokeWidth="1.55"
          d="m1 4 19 19M0 9l14 14M0 14l9 9"
        />
      </svg>
    ),
    Vercel: (
      <svg viewBox="0 0 24 24">
        <path fill="white" d="M12 3 23 22H1Z" />
      </svg>
    ),
    Pitch: <b style={{ fontSize: 21, lineHeight: 1 }}>P</b>,
    Notion: (
      <b
        style={{
          fontFamily: "Georgia",
          fontSize: 19,
          border: "2px solid",
          lineHeight: 1,
          padding: "0 2px",
          transform: "rotate(-6deg)",
        }}
      >
        N
      </b>
    ),
    Figma: (
      <svg viewBox="0 0 24 24">
        {["#ff513b", "#ff877d", "#a763ff", "#31bcff", "#0cce87"].map((c, i) => (
          <circle
            key={i}
            fill={c}
            cx={8.5 + (i % 2) * 7}
            cy={5 + Math.floor(i / 2) * 7}
            r="3.8"
          />
        ))}
      </svg>
    ),
    Raycast: (
      <span
        style={{ color: "#ff5454", transform: "rotate(-45deg)", fontSize: 26 }}
      >
        ◩
      </span>
    ),
    Framer: (
      <svg viewBox="0 0 24 24">
        <path fill="white" d="M4 1h16v8zm0 8h16v8H4zm0 8h8v7z" />
      </svg>
    ),
    Supabase: <b style={{ color: "#48deac", fontSize: 22 }}>ϟ</b>,
  };
  return (
    <span className={"brand " + (logo[name] ? name : "other")}>
      {logo[name] || name.slice(0, 1).toUpperCase()}
    </span>
  );
}
export { useLive } from "./live";
export function remaining(end: string | null, now: number) {
  if (!end) return "Until outbid";
  const s = Math.max(0, Math.floor((+new Date(end) - now) / 1000));
  return s
    ? [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":")
    : "Ended";
}
export const ago = (stamp: string, now: number) => {
  const s = Math.max(0, (now - Date.parse(stamp)) / 1000);
  return s < 60
    ? "Just now"
    : s < 3600
      ? Math.floor(s / 60) + "m ago"
      : s < 86400
        ? Math.floor(s / 3600) + "h ago"
        : Math.floor(s / 86400) + "d ago";
};
export async function request(
  path: string,
  body?: unknown,
  key = crypto.randomUUID() as string,
) {
  const r = await fetch(
    path,
    body
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": key,
          },
          body: JSON.stringify(body),
        }
      : { cache: "no-store", signal: AbortSignal.timeout(8000) },
  );
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Please retry");
  return result;
}
