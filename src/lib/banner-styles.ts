export const BANNER_STYLE_IDS = [
  "default",
  "peach",
  "sky",
  "lavender",
  "sage",
  "sand",
  "mist",
  "dots",
  "grid",
  "linen",
] as const;

export type BannerStyleId = (typeof BANNER_STYLE_IDS)[number];

export type BannerStyleOption = {
  id: BannerStyleId;
  label: string;
  swatch: string;
  border: string;
  pattern?: "dots" | "grid" | "linen";
};

export const BANNER_STYLES: readonly BannerStyleOption[] = [
  {
    id: "default",
    label: "Clean white",
    swatch: "#ffffff",
    border: "#e2e8f0",
  },
  {
    id: "peach",
    label: "Warm peach",
    swatch: "linear-gradient(100deg, #ffffff 0%, #ffffff 28%, #ffebd2 68%, #ffd4a8 100%)",
    border: "#f2d3b1",
  },
  {
    id: "sky",
    label: "Ice blue",
    swatch: "linear-gradient(100deg, #ffffff 0%, #ffffff 28%, #e6f0ff 68%, #cde0ff 100%)",
    border: "#c4d8f5",
  },
  {
    id: "lavender",
    label: "Soft lavender",
    swatch: "linear-gradient(100deg, #ffffff 0%, #ffffff 28%, #efe9ff 68%, #ddd0ff 100%)",
    border: "#d5c7f5",
  },
  {
    id: "sage",
    label: "Soft sage",
    swatch: "linear-gradient(100deg, #ffffff 0%, #ffffff 28%, #e4f6ec 68%, #c7ead6 100%)",
    border: "#bfdfc9",
  },
  {
    id: "sand",
    label: "Warm sand",
    swatch: "linear-gradient(100deg, #ffffff 0%, #ffffff 28%, #f6efe0 68%, #e9dabf 100%)",
    border: "#e0d2b6",
  },
  {
    id: "mist",
    label: "Slate mist",
    swatch: "linear-gradient(100deg, #ffffff 0%, #ffffff 28%, #edf2f8 68%, #dae3ef 100%)",
    border: "#d1dce9",
  },
  {
    id: "dots",
    label: "Paper dots",
    swatch: "#fafbfd",
    border: "#dde3ee",
    pattern: "dots",
  },
  {
    id: "grid",
    label: "Graph grid",
    swatch: "#fafcff",
    border: "#d9e3f0",
    pattern: "grid",
  },
  {
    id: "linen",
    label: "Diagonal linen",
    swatch: "#fbfcfa",
    border: "#dfe3db",
    pattern: "linen",
  },
];

export const SAMPLE_BANNER_POOL: readonly BannerStyleId[] = [
  "peach",
  "sky",
  "lavender",
  "sage",
  "dots",
  "sand",
  "grid",
  "linen",
  "mist",
];

export function isValidBannerStyle(value: unknown): value is BannerStyleId {
  return (
    typeof value === "string" &&
    (BANNER_STYLE_IDS as readonly string[]).includes(value)
  );
}

export function randomBannerStyle(current?: string): BannerStyleId {
  const candidates = SAMPLE_BANNER_POOL.filter((id) => id !== current);
  const pick = Math.floor(Math.random() * candidates.length);
  return candidates[pick] ?? "peach";
}
