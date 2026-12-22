document.querySelectorAll(".egg").forEach((egg) => {
  const word = egg.querySelector(".egg-word");
  const text = word.textContent;
  const middle = (text.length - 1) / 2;
  if (!egg.hasAttribute("aria-label")) {
    const sub = egg.querySelector(".flow-sub");
    egg.setAttribute("aria-label", sub ? text + ", " + sub.textContent : text);
  }
  word.setAttribute("aria-hidden", "true");

  const letters = document.createElement("span");
  letters.className = "egg-letters";
  letters.setAttribute("aria-hidden", "true");
  Array.from(text).forEach((character, index) => {
    const letter = document.createElement("span");
    const offset = index - middle;
    letter.style.setProperty("--offset", offset);
    letter.style.setProperty("--delay", Math.round(Math.abs(offset) / middle * 120) + "ms");
    letter.textContent = character === " " ? "\u00a0" : character;
    letters.append(letter);
  });
  word.after(letters);

  let timer;
  function playBriefly() {
    clearTimeout(timer);
    egg.classList.add("playing");
    timer = setTimeout(() => egg.classList.remove("playing"), 2000);
  }
  egg.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") egg.classList.add("hovered");
  });
  egg.addEventListener("pointerleave", () => egg.classList.remove("hovered"));
  egg.addEventListener("pointercancel", () => egg.classList.remove("hovered"));
  egg.addEventListener("focus", () => {
    if (egg.matches(":focus-visible")) playBriefly();
  });
  egg.addEventListener("blur", () => egg.classList.remove("playing"));
  if (egg.tagName === "BUTTON") {
    egg.addEventListener("click", () => {
      if (!egg.classList.contains("hovered")) playBriefly();
    });
  }
});

(function foldMail() {
  const link = document.querySelector(".mail-icon");
  if (!link) return;
  const sheet = link.querySelector(".sheet");
  const page = sheet.querySelector(".page");
  const crease = sheet.querySelector(".crease");
  const flaps = [sheet.querySelector(".fold-left"), sheet.querySelector(".fold-right")];
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const mix = (a, b, t) => a + (b - a) * t;
  // A corner rotating around its crease traces a cosine in the front view.
  function fold(t, start, end) {
    const fraction = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return (1 - Math.cos(Math.PI * fraction)) / 2;
  }

  function render(t) {
    if (t < 0.3) {
      // Lift the envelope flap and open the body into an 18 x 18 sheet.
      const open = fold(t, 0, 0.19), flat = fold(t, 0.19, 0.3);
      const x = mix(1.75, 3, open), w = 24 - x;
      const y = mix(mix(3.75, 8, open), 3, flat);
      const h = mix(20.25, 21, open), r = 4 * (1 - open);
      const hinge = y + 2.35 * (1 - open), tip = mix(mix(12, 1.8, open), 3, flat);
      const round = 1.8 * (1 - open);
      const start = x + 0.65 * (1 - open);
      page.setAttribute("d", [
        `M${x+r} ${y}H${w-r}Q${w} ${y} ${w} ${y+r}`,
        `V${h-r}Q${w} ${h} ${w-r} ${h}H${x+r}Q${x} ${h} ${x} ${h-r}`,
        `V${y+r}Q${x} ${y} ${x+r} ${y}Z`
      ].join(""));
      crease.setAttribute("d", `M${start} ${hinge}L${12-round} ${tip}Q12 ${tip+round*0.75} ${12+round} ${tip}L${24-start} ${hinge}`);
      crease.removeAttribute("opacity");
      sheet.removeAttribute("transform");
      for (const flap of flaps) flap.removeAttribute("d");
      return;
    }

    // Bisect the 45-degree shoulders for the second pair of folds.
    const inset = 18 * Math.tan(Math.PI / 8);
    const turn = fold(t, 0.75, 1);
    const spread = fold(t, 0.86, 1);
    sheet.setAttribute("transform", `rotate(${45 * turn} 12 12)`);
    // Final outline in the sheet's coordinates, before its 45-degree turn.
    const nose = [mix(12, 12.566, spread), mix(3, -1.576, spread)];
    const tail = [mix(12, 11.01, spread), mix(21, 14.828, turn)];
    const tips = [[mix(12-inset, 3.161, spread), mix(21, 17.303, turn)],
                  [mix(12+inset, 20.627, spread), mix(21, 16.384, turn)]];
    page.setAttribute("d", `M${nose}L${tips[0]} ${tail} ${tips[1]}Z`);
    crease.setAttribute("d", `M${nose}L${tail}`);
    crease.setAttribute("opacity", 0.3 + 0.7 * turn);

    flaps.forEach((flap, i) => {
      const side = i ? 1 : -1;
      const corner = fold(t, 0.3 + i * 0.08, 0.54 + i * 0.08);
      const wing = fold(t, 0.58 + i * 0.045, 0.83 + i * 0.045);
      const edge = 12 + side * 9;
      const shoulder = [mix(edge, 12, wing), mix(12, 3 + 9 * Math.SQRT2, wing)];
      const base = [mix(edge, 12 + side * 9 / Math.SQRT2, wing),
                    mix(21, 3 + 27 / Math.SQRT2, wing)];
      // The tip first pivots across the diagonal, then tucks under the wing.
      const tip = [mix(edge, 12, corner), mix(3, 12, corner)];
      const outer = `M12 3L${shoulder} ${base} ${12+side*inset} 21Z`;
      const triangle = `M12 3L${tip} ${shoulder}Z`;
      flap.setAttribute("d", outer + triangle);
      flap.setAttribute("fill-opacity", 0.08 + 0.26 * corner + 0.18 * Math.sin(wing * Math.PI));
      flap.setAttribute("opacity", 1 - fold(wing, 0.58, 1));
    });
  }

  let progress = 0, target = 0, frame = 0, last;
  function tick(now) {
    const elapsed = Math.max(0, now - last);
    last = now;
    progress = target ? Math.min(1, progress + elapsed / 1150) : Math.max(0, progress - elapsed / 780);
    render(progress);
    frame = progress === target ? 0 : requestAnimationFrame(tick);
  }
  function sync() {
    target = link.matches(":hover, :focus-visible") ? 1 : 0;
    if (reduced?.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      progress = target;
      render(progress);
    } else if (!frame && progress !== target) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  for (const event of ["pointerenter", "pointerleave", "focus", "blur"]) link.addEventListener(event, sync);
  reduced?.addEventListener("change", sync);
})();
