document.querySelectorAll(".hobby").forEach((hobby) => {
  const word = hobby.querySelector(".hobby-word");
  const text = word.textContent;
  const middle = (text.length - 1) / 2;
  if (!hobby.hasAttribute("aria-label")) hobby.setAttribute("aria-label", text);
  word.setAttribute("aria-hidden", "true");

  const letters = document.createElement("span");
  letters.className = "hobby-letters";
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
    hobby.classList.add("playing");
    timer = setTimeout(() => hobby.classList.remove("playing"), 2000);
  }
  hobby.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") hobby.classList.add("hovered");
  });
  hobby.addEventListener("pointerleave", () => hobby.classList.remove("hovered"));
  hobby.addEventListener("pointercancel", () => hobby.classList.remove("hovered"));
  hobby.addEventListener("focus", () => {
    if (hobby.matches(":focus-visible")) playBriefly();
  });
  hobby.addEventListener("blur", () => hobby.classList.remove("playing"));
  if (hobby.tagName === "BUTTON") {
    hobby.addEventListener("click", () => {
      if (!hobby.classList.contains("hovered")) playBriefly();
    });
  }
});
