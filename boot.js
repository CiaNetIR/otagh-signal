import init, { mount } from "./signal.js?v=4";

const w = window;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = window.matchMedia("(pointer: fine)").matches;

function armMotion() {
  const root = document.getElementById("signal-root");
  if (!root || root.dataset.motion) return;
  root.dataset.motion = "1";

  if (!reduce) {
    const veil = document.createElement("div");
    veil.className = "veil";
    veil.innerHTML = "<span>CiaNet</span>";
    root.appendChild(veil);
    setTimeout(() => veil.remove(), 1200);
  }

  let tx = 0;
  let ty = 0;
  let px = 0;
  let py = 0;
  let vx = 0;
  let vy = 0;
  let mx = innerWidth / 2;
  let my = innerHeight / 2;
  let cx = mx;
  let cy = my;
  const dot = document.createElement("i");
  dot.className = "cursor";
  if (fine && !reduce) root.appendChild(dot);

  let drag = false;
  let lastX = 0;
  let offset = 0;
  let ov = 0;
  const place = () => {
    const el = root.querySelector(".strip-track");
    if (el) el.style.transform = `translate3d(${offset}px,0,0)`;
  };
  const limits = () => {
    const el = root.querySelector(".strip-track");
    if (!el || !el.parentElement) return [0, 0];
    return [0, Math.min(0, el.parentElement.clientWidth - el.scrollWidth)];
  };

  root.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-film]");
    if (!b) return;
    const v = root.querySelector("video");
    if (!v) return;
    if (v.paused) {
      v.play();
      b.textContent = "توقف فیلم";
    } else {
      v.pause();
      b.textContent = "پخش فیلم";
    }
  });
  root.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".strip")) return;
    drag = true;
    lastX = e.clientX;
    ov = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  });
  root.addEventListener("pointerup", () => {
    drag = false;
  });
  root.addEventListener("pointercancel", () => {
    drag = false;
  });

  root.addEventListener(
    "pointermove",
    (e) => {
      const b = root.getBoundingClientRect();
      tx = (e.clientX - b.left) / b.width - 0.5;
      ty = (e.clientY - b.top) / b.height - 0.5;
      mx = e.clientX;
      my = e.clientY;
      if (drag) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        ov = dx;
        offset += dx;
        place();
      }
      if (fine && !reduce) {
        root.querySelectorAll(".nav button").forEach((btn) => {
          const r = btn.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          if (Math.hypot(dx, dy) < 88) {
            btn.style.transform = `translate3d(${(dx * 0.15).toFixed(1)}px, ${(dy * 0.2).toFixed(1)}px, 0)`;
          } else btn.style.transform = "";
        });
      }
    },
    { passive: true },
  );

  const tick = () => {
    if (!reduce) {
      vx += (tx - px) * 0.085;
      vy += (ty - py) * 0.085;
      vx *= 0.72;
      vy *= 0.72;
      px += vx;
      py += vy;
      root.style.setProperty("--px", px.toFixed(4));
      root.style.setProperty("--py", py.toFixed(4));
      if (fine) {
        cx += (mx - cx) * 0.28;
        cy += (my - cy) * 0.28;
        dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      }
      if (!drag) {
        ov *= 0.94;
        offset += ov;
        const [, min] = limits();
        if (offset > 0) {
          offset += (0 - offset) * 0.16;
          ov *= 0.6;
        } else if (offset < min) {
          offset += (min - offset) * 0.16;
          ov *= 0.6;
        }
        if (Math.abs(ov) > 0.2 || offset > 0.4 || offset < min - 0.4) place();
      }
    }
    requestAnimationFrame(tick);
  };
  tick();

  if (reduce) {
    root.querySelectorAll("video").forEach((v) => {
      v.pause();
      v.removeAttribute("autoplay");
    });
  }
}

if (!w.__signalBoot) {
  w.__signalBoot = (async () => {
    await init();
    w.__signalMount = () => {
      mount("signal-root");
      armMotion();
    };
    document.dispatchEvent(new Event("signal-ready"));
  })();
}
await w.__signalBoot;
w.__signalMount?.();
