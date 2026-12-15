import "./vendor/number-flow.js";

// Keep the full comparison in the article if the enhancement can't load.
const chart = document.querySelector(".coverage");
const number = chart.querySelector("number-flow");
const qualifier = chart.querySelector(".qualifier");
const strip = chart.querySelector(".coverage-strip");
const result = chart.querySelector("output");

function renderCoverage() {
  const before = chart.querySelector("input:checked").value === "before";
  const value = before ? 1 : 80;
  qualifier.textContent = before ? "About" : "Over";
  number.update(value);
  strip.style.setProperty("--coverage", value + "%");
  result.textContent = `${qualifier.textContent} ${value}% article tracking coverage`;
}

number.numberSuffix = "%";
number.respectMotionPreference = true;
renderCoverage();
chart.addEventListener("change", renderCoverage);
chart.hidden = false;
