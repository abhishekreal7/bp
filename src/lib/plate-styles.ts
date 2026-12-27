export const PLATE_STYLE_IDS = [
  "classic",
  "laurel",
  "fan",
  "celtic",
  "star",
  "fleur",
  "blossom",
  "wave",
] as const;

export type PlateStyleId = (typeof PLATE_STYLE_IDS)[number];

export type PlateStyleOption = {
  id: PlateStyleId;
  label: string;
  size: number;
  /** Inner SVG markup for the top-left corner in a `0 0 size size` viewBox. */
  motif: string;
};

const GRAD =
  "<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>" +
  "<stop stop-color='#6c7789'/><stop offset='.35' stop-color='#f5f8fc'/>" +
  "<stop offset='.7' stop-color='#99a3b4'/><stop offset='1' stop-color='#636e80'/>" +
  "</linearGradient></defs>";

export const PLATE_STYLES: readonly PlateStyleOption[] = [
  {
    id: "classic",
    label: "Classic Scroll",
    size: 40,
    motif:
      "<path d='M2 24C2 13 4 7 9 4.5C13 2.5 20 2 29 2C21 3.5 16 5 13 8C16 7 19 7.5 17 10C15 12 11 10 11 7.5C8.5 9.5 7 13 5.5 18C7 15 9 14 9.5 16C10 18 7.5 19.5 5 19.5C3.5 22 2.5 25 2 24Z' fill='url(#g)' stroke='#566173' stroke-width='.65' stroke-linejoin='round'/>" +
      "<path d='M4.5 12Q6.5 6.5 12 4.5' fill='none' stroke='#fff' stroke-width='.8' opacity='.85'/>",
  },
  {
    id: "laurel",
    label: "Laurel",
    size: 44,
    motif:
      "<path d='M3 38Q3 12 13 6Q22 2 38 3' fill='none' stroke='#566173' stroke-width='1' stroke-linecap='round'/>" +
      "<path d='M4 28Q9 26 11 21Q6 22 4 28ZM5 21Q10 19 12 14Q7 15 5 21ZM9 14Q14 13 17 8Q12 9 9 14ZM16 8Q22 9 26 5Q20 4 16 8ZM24 5Q30 7 35 4Q29 2 24 5Z' fill='url(#g)' stroke='#566173' stroke-width='.55' stroke-linejoin='round'/>" +
      "<path d='M3 25Q1 21 3 16Q5 20 3 25ZM5 17Q3 12 7 9Q8 14 5 17ZM12 9Q11 5 16 4Q16 8 12 9Z' fill='url(#g)' stroke='#566173' stroke-width='.5' stroke-linejoin='round'/>",
  },
  {
    id: "fan",
    label: "Scallop Fan",
    size: 42,
    motif:
      "<path d='M3 3L3 28Q5 28 7 25L3 3Z' fill='url(#g)' stroke='#566173' stroke-width='.55' stroke-linejoin='round'/>" +
      "<path d='M3 3L9 27Q13 26 14 22L3 3Z' fill='url(#g)' stroke='#566173' stroke-width='.55' stroke-linejoin='round'/>" +
      "<path d='M3 3L16 22Q20 20 21 16L3 3Z' fill='url(#g)' stroke='#566173' stroke-width='.55' stroke-linejoin='round'/>" +
      "<path d='M3 3L22 15Q25 12 26 9L3 3Z' fill='url(#g)' stroke='#566173' stroke-width='.55' stroke-linejoin='round'/>" +
      "<path d='M3 3L26 8Q28 5 28 3L3 3Z' fill='url(#g)' stroke='#566173' stroke-width='.55' stroke-linejoin='round'/>" +
      "<circle cx='5' cy='5' r='3' fill='url(#g)' stroke='#566173' stroke-width='.6'/>",
  },
  {
    id: "celtic",
    label: "Celtic Knot",
    size: 44,
    motif:
      "<path d='M3 36Q3 12 12 12Q22 12 22 4' fill='none' stroke='#566173' stroke-width='4.2' stroke-linecap='round'/>" +
      "<path d='M3 36Q3 12 12 12Q22 12 22 4' fill='none' stroke='url(#g)' stroke-width='2.6' stroke-linecap='round'/>" +
      "<path d='M36 3Q12 3 12 12Q12 22 4 22' fill='none' stroke='#566173' stroke-width='4.2' stroke-linecap='round'/>" +
      "<path d='M36 3Q12 3 12 12Q12 22 4 22' fill='none' stroke='url(#g)' stroke-width='2.6' stroke-linecap='round'/>" +
      "<circle cx='12' cy='12' r='4.5' fill='none' stroke='#566173' stroke-width='3'/>" +
      "<circle cx='12' cy='12' r='4.5' fill='none' stroke='url(#g)' stroke-width='1.5'/>",
  },
  {
    id: "star",
    label: "Compass Star",
    size: 44,
    motif:
      "<path d='M2 38Q10 14 38 2' fill='none' stroke='#636e80' stroke-width='1' opacity='.8'/>" +
      "<path d='M2 24Q8 10 24 2' fill='none' stroke='#8a94a6' stroke-width='.7' opacity='.75'/>" +
      "<path d='M13 3L15.3 10.7L23 13L15.3 15.3L13 23L10.7 15.3L3 13L10.7 10.7Z' fill='url(#g)' stroke='#566173' stroke-width='.65' stroke-linejoin='round'/>" +
      "<circle cx='13' cy='13' r='1.7' fill='#fff' opacity='.9'/>",
  },
  {
    id: "fleur",
    label: "Fleur-de-lis",
    size: 44,
    motif:
      "<path d='M3 30C3 16 7 8 15 5C11 10 10 15 11 20C9 17 6 18 6 22C6 25 4.5 28 3 30Z' fill='url(#g)' stroke='#566173' stroke-width='.55'/>" +
      "<path d='M30 3C16 3 8 7 5 15C10 11 15 10 20 11C17 9 18 6 22 6C25 6 28 4.5 30 3Z' fill='url(#g)' stroke='#566173' stroke-width='.55'/>" +
      "<path d='M6 6L21 21M10 16Q15 15 16 10' fill='none' stroke='#566173' stroke-width='1.1' stroke-linecap='round'/>" +
      "<path d='M18 18Q12 18 10 13Q15 10 18 18ZM18 18Q18 12 13 10Q10 15 18 18Z' fill='url(#g)' stroke='#566173' stroke-width='.55'/>" +
      "<circle cx='12' cy='12' r='2.6' fill='url(#g)' stroke='#566173' stroke-width='.55'/>",
  },
  {
    id: "blossom",
    label: "Blossom",
    size: 46,
    motif:
      "<path d='M16 16Q24 14 29 19Q23 24 16 16ZM16 16Q14 24 19 29Q24 23 16 16Z' fill='url(#g)' stroke='#566173' stroke-width='.55'/>" +
      "<path d='M14 14C10 5 17 3 18 9C24 6 26 12 20 15C24 20 18 24 14 19C9 24 4 19 9 15C4 11 9 5 14 14Z' fill='url(#g)' stroke='#566173' stroke-width='.6' stroke-linejoin='round'/>" +
      "<circle cx='14' cy='14' r='3' fill='#f5f8fc' stroke='#566173' stroke-width='.6'/>" +
      "<circle cx='14' cy='14' r='1.3' fill='#828c9e'/>" +
      "<path d='M4 34Q6 29 10 28Q8 33 4 34ZM34 4Q29 6 28 10Q33 8 34 4Z' fill='url(#g)' stroke='#566173' stroke-width='.5'/>",
  },
  {
    id: "wave",
    label: "Wave Scroll",
    size: 46,
    motif:
      "<path d='M2 34C2 20 5 14 11 11C7 17 8 23 13 23C16 23 17 19 14 17C16 14 22 14 22 19C22 25 14 29 7 29C4 31 3 33 2 34Z' fill='url(#g)' stroke='#566173' stroke-width='.55' stroke-linejoin='round'/>" +
      "<path d='M34 2C20 2 14 5 11 11C17 7 23 8 23 13C23 16 19 17 17 14C14 16 14 22 19 22C25 22 29 14 29 7C31 4 33 3 34 2Z' fill='url(#g)' stroke='#566173' stroke-width='.55' stroke-linejoin='round'/>" +
      "<path d='M5 10Q7 6 12 5' fill='none' stroke='#fff' stroke-width='.8' opacity='.85'/>",
  },
];

export function isValidPlateStyle(value: unknown): value is PlateStyleId {
  return (
    typeof value === "string" &&
    (PLATE_STYLE_IDS as readonly string[]).includes(value)
  );
}

/** Builds 4-corner CSS background-image URLs (TL, TR, BL, BR). */
export function plateCornerImages(style: PlateStyleOption): string {
  const s = style.size;
  const transforms = [
    "",
    `matrix(-1 0 0 1 ${s} 0)`,
    `matrix(1 0 0 -1 0 ${s})`,
    `matrix(-1 0 0 -1 ${s} ${s})`,
  ];
  return transforms
    .map((t) => {
      const inner = t ? `<g transform='${t}'>${style.motif}</g>` : style.motif;
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}' viewBox='0 0 ${s} ${s}'>${GRAD}${inner}</svg>`;
      return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    })
    .join(", ");
}
