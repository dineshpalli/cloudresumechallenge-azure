import { useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { BlurFade } from "./blur-fade";
import { Dock, DockIcon } from "./dock";
import { AnimatedBeam } from "./animated-beam";
import { CardContainer, CardItem } from "./3d-card";

// Move the real nodes into the component slots. Keep links, alternate text,
// SVG clip paths and pointer tracking attached to the original artwork.
function Original({ node }) {
  const ref = useRef(null);
  useLayoutEffect(() => { ref.current.append(node); }, [node]);
  return <span className="motion-slot" ref={ref} />;
}

function Connector({ index }) {
  const containerRef = useRef(null);
  const fromRef = useRef(null);
  const toRef = useRef(null);
  return (
    <span ref={containerRef} className="wire">
      <i ref={fromRef} /><i ref={toRef} />
      {[20, 0, -20].map((curve, i) => (
        <AnimatedBeam key={curve} {...{ containerRef, fromRef, toRef }}
          className={curve ? "wire-curve" : "wire-line"}
          curvature={curve} pathColor={curve ? "#436f62" : "#b45425"}
          pathOpacity={curve ? 0.22 : 0.3} pathWidth={curve ? 2 : 2.8}
          gradientStartColor={curve ? "#165444" : "#ac4112"}
          gradientStopColor={curve ? "#74aa90" : "#ff9c4a"}
          duration={1.45} delay={index * 0.63 + i * 0.17} repeatDelay={1.07} />
      ))}
    </span>
  );
}

// Aceternity's scroll-linked rail, measured again when native details open.
// Cache the row positions so scrolling never needs to measure the layout.
function timeline(signal) {
  const list = document.querySelector("#career-timeline");
  const rows = [...list.children];
  let top, height, marks, frame, last = -1;
  function paint() {
    frame = null;
    const y = Math.max(0, Math.min(height, scrollY + innerHeight * 0.45 - top));
    list.style.setProperty("--read", y / height);
    const current = marks.findLastIndex(mark => mark <= y);
    if (last === current) return;
    rows.forEach((row, i) => {
      row.classList.toggle("passed", i <= current);
      row.classList.toggle("reading", i === current);
    });
    last = current;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function measure() {
    const rect = list.getBoundingClientRect();
    top = rect.top + scrollY;
    height = rect.height || 1;
    marks = rows.map(row => {
      const dot = getComputedStyle(row, "::before");
      return row.offsetTop + parseFloat(dot.top) + parseFloat(dot.height) / 2;
    });
    schedule();
  }
  const observer = new ResizeObserver(measure);
  observer.observe(list);
  observer.observe(document.body);
  window.addEventListener("scroll", schedule, { passive: true, signal });
  window.addEventListener("resize", measure, { signal });
  signal.addEventListener("abort", () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    list.style.removeProperty("--read");
    rows.forEach(row => row.classList.remove("reading", "passed"));
  });
  measure();
}

function enhance(signal) {
  const main = document.querySelector("main");
  main.classList.add("motion-study");
  signal.addEventListener("abort", () => main.classList.remove("motion-study"));

  function mount(node, name, content) {
    const host = document.createElement("div");
    host.className = name;
    node.replaceWith(host);
    const root = createRoot(host);
    root.render(content);
    signal.addEventListener("abort", () => {
      root.unmount();
      host.replaceWith(node);
    });
  }

  const title = main.querySelector("h1");
  mount(title, "name-reveal",
    <BlurFade duration={0.64} offset={12} direction="up" blur="8px">
      <Original node={title} />
    </BlurFade>);

  const links = main.querySelector(".contact-social");
  const icons = [...links.children];
  mount(links, "contact-social motion-dock",
    <Dock iconSize={44} iconMagnification={61} iconDistance={90} direction="bottom">
      {icons.map(icon => <DockIcon key={icon.href}><Original node={icon} /></DockIcon>)}
    </Dock>);
  signal.addEventListener("abort", () => links.append(...icons));

  main.querySelectorAll(".projects .project-art").forEach(art => {
    mount(art, "print-mount",
      <CardContainer className="print-plane">
        <CardItem translateZ={22} className="print-face"><Original node={art} /></CardItem>
      </CardContainer>);
  });

  // Only run the SVG gradients while this part of the page is visible.
  const flow = main.querySelector(".flow-stages");
  const roots = [...flow.querySelectorAll(".flow-rule")].map(slot => createRoot(slot));
  const observer = new IntersectionObserver(([entry]) => {
    roots.forEach((root, index) => root.render(entry.isIntersecting ? <Connector index={index} /> : null));
  }, { rootMargin: "60px" });
  observer.observe(flow);
  signal.addEventListener("abort", () => {
    observer.disconnect();
    roots.forEach(root => root.unmount());
  });
  timeline(signal);
}

export function start() {
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let running;
  function sync() {
    running?.abort();
    if (preference.matches) return;
    running = new AbortController();
    enhance(running.signal);
  }
  preference.addEventListener("change", sync);
  sync();
}
