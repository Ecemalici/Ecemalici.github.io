// Interactive uplift curve: how many extra visits if the email goes to the best X%?
const curve = document.getElementById("curve");
const slider = document.getElementById("sent");
const gains = JSON.parse(curve.dataset.gains); // one value for every 5% of customers
const cx = (i) => (i / (gains.length - 1)) * 780 + 10;
const cy = (v) => 288 - (v / 50) * 278;

function drawCurve() {
  const i = slider.value / 5;
  const total = gains[gains.length - 1];
  const line = (points) => "M" + points.map((v, k) => `${cx(k)} ${cy(v)}`).join("L");
  curve.innerHTML = `
    <path d="${line(gains.slice(0, i + 1))}L${cx(i)} ${cy(0)}L${cx(0)} ${cy(0)}Z" fill="#7a4dff" opacity=".35"/>
    <path d="M${cx(0)} ${cy(0)}L${cx(20)} ${cy(total)}" stroke="#b6bde6" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>
    <path d="${line(gains)}" fill="none" stroke="#a88bff" stroke-width="4" stroke-linejoin="round"/>
    <path d="M${cx(0)} ${cy(0)}H790" stroke="#5663b8"/>
    <circle cx="${cx(i)}" cy="${cy(gains[i])}" r="9" fill="#fff"/>`;
  document.getElementById("visits").textContent = Math.round(gains[i]);
  document.getElementById("random").textContent = Math.round((total * i) / 20);
  document.getElementById("pct").textContent = slider.value + "%";
}
slider.addEventListener("input", drawCurve);
drawCurve();

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // Typed line under the name
  const typed = document.getElementById("typed");
  const lines = ["a data scientist", "a planner by training", "curious about people"];
  let n = 0, k = lines[0].length, dir = -1;
  const step = () => {
    k += dir;
    typed.textContent = lines[n].slice(0, k);
    let wait = dir > 0 ? 70 : 32;
    if (dir > 0 && k === lines[n].length) { dir = -1; wait = 2600; }
    else if (dir < 0 && k === 0) { dir = 1; n = (n + 1) % lines.length; wait = 300; }
    setTimeout(step, wait);
  };
  setTimeout(step, 2600);
}
