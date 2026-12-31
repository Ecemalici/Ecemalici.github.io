// Interactive uplift curve: how many extra visits if the email goes to the best X%?
const curve = document.getElementById("curve");
const slider = document.getElementById("sent");
const gains = JSON.parse(curve.dataset.gains); // one value for every 5% of customers
const max = 50;
const x = (i) => (i / (gains.length - 1)) * 780 + 10;
const y = (v) => 405 - (v / max) * 390;

function draw() {
  const i = slider.value / 5;
  const total = gains[gains.length - 1];
  const line = (points) => "M" + points.map((v, k) => `${x(k)} ${y(v)}`).join("L");
  const area = `${line(gains.slice(0, i + 1))}L${x(i)} ${y(0)}L${x(0)} ${y(0)}Z`;
  curve.innerHTML = `
    <path d="${area}" fill="#4a5dff" opacity=".3"/>
    <path d="M${x(0)} ${y(0)}L${x(20)} ${y(total)}" stroke="#a8a8a8" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>
    <path d="${line(gains)}" fill="none" stroke="#6f7fff" stroke-width="4" stroke-linejoin="round"/>
    <path d="M${x(0)} ${y(0)}H790" stroke="#777"/>
    <circle cx="${x(i)}" cy="${y(gains[i])}" r="9" fill="#fff"/>`;
  document.getElementById("visits").textContent = Math.round(gains[i]);
  document.getElementById("random").textContent = Math.round((total * i) / 20);
  document.getElementById("pct").textContent = slider.value + "%";
}
slider.addEventListener("input", draw);
draw();
