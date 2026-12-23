export const BANNER_STYLE_IDS = [
  "default",
  "mist",
  "sky",
  "sand",
  "sage",
  "lavender",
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
    id: "mist",
    label: "Slate mist",
    swatch: "linear-gradient(120deg, #f8fafc 0%, #eef2f7 100%)",
    border: "#d8e0eb",
  },
  {
    id: "sky",
    label: "Ice blue",
    swatch: "linear-gradient(120deg, #f4f9ff 0%, #e7f0ff 100%)",
    border: "#cbdcf7",
  },
  {
    id: "sand",
    label: "Warm sand",
    swatch: "linear-gradient(120deg, #fdfbf6 0%, #f5eee0 100%)",
    border: "#e4d8c0",
  },
  {
    id: "sage",
    label: "Soft sage",
    swatch: "linear-gradient(120deg, #f4faf7 0%, #e6f3ec 100%)",
    border: "#cae0d4",
  },
  {
    id: "lavender",
    label: "Soft lavender",
    swatch: "linear-gradient(120deg, #f9f7ff 0%, #f0ebfe 100%)",
    border: "#dcd2f6",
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
  "mist",
  "sky",
  "sand",
  "sage",
  "dots",
  "lavender",
  "grid",
  "linen",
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
  return candidates[pick] ?? "mist";
}
