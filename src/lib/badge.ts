export function badgeSnippet(url: string, former = false, earlyBacker = false) {
  const href = url
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
  const kicker = former
    ? "FORMER #1 ON"
    : earlyBacker
      ? "EARLY BACKER ·"
      : "FEATURED ON";
  const accent = former || earlyBacker;
  const border = accent ? "#e9cb76" : "#dce4f2";
  const bg = accent
    ? "linear-gradient(180deg,#fffdf5,#fff7de)"
    : "linear-gradient(180deg,#ffffff,#f7f9fd)";
  const kickerColor = accent ? "#9a6b0f" : "#64748b";
  const markBg = accent ? "#1f1809" : "#0f172a";
  const markFill = accent ? "#f8de88" : "#ffffff";

  return `<a href="${href}" style="display:inline-flex;align-items:center;gap:10px;padding:7px 15px 7px 8px;border:1px solid ${border};border-radius:11px;background:${bg};box-shadow:0 2px 8px rgba(15,23,42,.06);font-family:Inter,'SF Pro Display',system-ui,-apple-system,sans-serif;text-decoration:none;line-height:1;-webkit-font-smoothing:antialiased"><span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:${markBg}"><svg width="16" height="16" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path fill="${markFill}" fill-rule="evenodd" d="M3 7.3Q3 5.8 4.5 5.3L17 1.5C28 -2 32 12 22 15.5L3 22ZM10 10V14L18.5 11C21.3 10 20.3 6.7 17.5 7.6Z"/><path fill="${markFill}" fill-rule="evenodd" opacity=".82" d="M3 24.5L24.7 16.6C32 19.5 30 30.5 20 30.5H5Q3 30.5 3 28.5ZM10.5 25.5H19C22.7 25.5 22.5 21.2 19.5 22.2Z"/></svg></span><span style="display:flex;flex-direction:column;gap:3px;text-align:left"><span style="font-size:8px;font-weight:600;letter-spacing:.14em;color:${accent ? kickerColor : "#7c8aa5"}">${kicker}</span><span style="font-size:14.5px;font-weight:700;letter-spacing:-.04em;color:#0f172a">Bidapest</span></span></a>`;
}
