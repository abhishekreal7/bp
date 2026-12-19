if (process.env.NEXT_PUBLIC_POSTHOG_KEY && location.pathname === "/") {
  import("posthog-js").then(({ default: posthog }) =>
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      disable_session_recording: true,
      autocapture: false,
      capture_pageview: true,
    }),
  );
}
