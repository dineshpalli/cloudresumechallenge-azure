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
