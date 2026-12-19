export function timeAtTop(ms: number) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "<1 min";
  if (m < 60) return m + " min";
  return m < 1440
    ? Math.floor(m / 60) + "h " + (m % 60) + "m"
    : Math.floor(m / 1440) + "d " + Math.floor((m % 1440) / 60) + "h";
}
export function shareIntent(
  url: string,
  clicks: number,
  current: boolean,
  heldTop = true,
) {
  const lead = current
    ? "Just took #1 on @Bidapest"
    : heldTop
      ? "We held #1 on @Bidapest"
      : "We're on the @Bidapest leaderboard";
  const text =
    lead +
    " — " +
    clicks.toLocaleString("en-US") +
    " clicks so far. Try to outbid us 👇 " +
    url;
  return "https://twitter.com/intent/tweet?" + new URLSearchParams({ text });
}
