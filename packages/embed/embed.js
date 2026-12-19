(() => {
  const script = document.currentScript;
  const id = script.dataset.slotId;
  if (!id || !/^[a-f0-9-]{36}$/i.test(id)) return;
  const frame = document.createElement("iframe");
  frame.src = new URL("/slot/" + id, script.src).href;
  frame.title = "Sponsored placement";
  frame.style.cssText =
    "display:block;width:100%;height:520px;border:0;color-scheme:normal";
  script.after(frame);
})();
