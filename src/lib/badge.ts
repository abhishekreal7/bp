export function badgeSnippet(url: string, former = false, earlyBacker = false) {
  const href = url
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
  const label =
    (former ? "Former #1 on Bidapest" : "Featured on Bidapest") +
    (earlyBacker ? " · Early Backer" : "");
  return `<a href="${href}" style="display:inline-block;padding:5px 10px;border:1px solid #ccd9fa;border-radius:6px;background:#fff;color:#315acb;font:600 12px system-ui;text-decoration:none">${label}</a>`;
}
