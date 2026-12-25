import init, { mount } from "./signal.js?v=5";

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
