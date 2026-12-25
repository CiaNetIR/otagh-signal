import init, { mount } from "./signal.js?v=10";

const w = window;
if (!w.__signalBoot) {
  w.__signalBoot = (async () => {
    await init();
    w.__signalMount = () => mount("signal-root");
    document.dispatchEvent(new Event("signal-ready"));
  })();
}
await w.__signalBoot;
w.__signalMount?.();

document.addEventListener("pointerdown", (e) => {
  const dock = e.target.closest?.(".dock");
  if (dock) dock.classList.add("holding");
});
const release = () => document.querySelectorAll(".dock.holding").forEach((d) => d.classList.remove("holding"));
document.addEventListener("pointerup", release);
document.addEventListener("pointercancel", release);
