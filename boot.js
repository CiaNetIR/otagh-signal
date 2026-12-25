import init, { mount } from "./signal.js";

const w = window;
function armPointer() {
  const root = document.getElementById("signal-root");
  if (!root || root.dataset.ptr) return;
  root.dataset.ptr = "1";
  const fine = window.matchMedia("(pointer: fine)").matches;
  if (!fine) return;
  root.addEventListener(
    "pointermove",
    (e) => {
      const b = root.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5;
      const y = (e.clientY - b.top) / b.height - 0.5;
      root.style.setProperty("--px", x.toFixed(3));
      root.style.setProperty("--py", y.toFixed(3));
    },
    { passive: true },
  );
}
if (!w.__signalBoot) {
  w.__signalBoot = (async () => {
    await init();
    w.__signalMount = () => {
      mount("signal-root");
      armPointer();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        document.querySelectorAll("#signal-root video").forEach((v) => {
          v.pause();
          v.removeAttribute("autoplay");
        });
      }
    };
    document.dispatchEvent(new Event("signal-ready"));
  })();
}
await w.__signalBoot;
w.__signalMount?.();
