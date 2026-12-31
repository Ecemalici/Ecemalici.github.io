// Two small classifiers that run in the browser. Weights: data/models.json?v=e1a40532
// The text cleaning below must match the training script exactly.
const STOP = new Set("the a an is are was were to of in on for and or it this that be with at by do does did has have had can i me my we you your her she ecem s please what how".split(" "));
const clean = (s) => s.toLowerCase().replaceAll("a/b", "ab").replaceAll("e-", "e")
  .replace(/[^a-z0-9ğüşöçıâ ]/g, " ").replace(/\s+/g, " ").trim();
const keep = (s) => clean(s).split(" ").filter((w) => w && !STOP.has(w));

function words(s) {
  const w = keep(s).map((x) => (x.length > 4 ? x.replace(/(ing|ers|er|ed|es|s)$/, "") : x));
  return w.concat(w.slice(1).map((b, i) => w[i] + "_" + b));
}
function pieces(s) {
  const t = " " + keep(s).join(" ") + " ";
  const out = [];
  for (const n of [3, 4, 5]) for (let i = 0; i + n <= t.length; i++) out.push(t.slice(i, i + n));
  return out;
}
function softmax(z) {
  const top = Math.max(...z);
  const e = z.map((v) => Math.exp(v - top));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}
// Returns the probability of each topic, and how many known features were found
function predict(model, tokens, scale, k) {
  const count = new Map();
  for (const t of tokens) if (model.index.has(t)) count.set(t, (count.get(t) || 0) + 1);
  let norm = 1;
  if (scale) norm = Math.sqrt([...count.values()].reduce((a, b) => a + b, 0)) || 1;
  const z = Array.from({ length: k }, (_, c) => (model.b ? model.b[c] / 100 : 0));
  for (const [t, n] of count) {
    const row = model.index.get(t) * k;
    const x = scale ? Math.sqrt(n) / norm : n;
    for (let c = 0; c < k; c++) z[c] += (x * model.w[row + c]) / 100;
  }
  return { p: softmax(z), found: count.size };
}
const best = (p) => p.indexOf(Math.max(...p));
const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text ?? "", className: cls ?? "" });

let M;
const ready = fetch("data/models.json?v=e1a40532").then((r) => r.json()).then((d) => {
  for (const m of [d.nb, d.lr]) m.index = new Map(m.v.map((t, i) => [t, i]));
  M = d;
});
function classify(q) {
  const k = M.labels.length;
  return [predict(M.nb, words(q), false, k), predict(M.lr, pieces(q), true, k)];
}

const reply = document.getElementById("reply");
const input = document.getElementById("q");

function answerBlock(label, color) {
  const [, text, link] = M.answers[label];
  const p = el("p", text + " ");
  p.style.setProperty("--c", color);
  const a = el("a", "See more");
  a.href = link;
  p.append(a);
  return p;
}
async function ask(q) {
  try { await ready; } catch { reply.replaceChildren(el("p", "The models didn’t load. Refresh the page to try again.")); return; }
  const [a, b] = classify(q);
  const names = ["Naive Bayes", "Logistic regression"];
  const colors = ["#a88bff", "#6f9bff"];
  const picks = [a, b].map((m) => best(m.p));
  const sure = [a, b].map((m, i) => m.p[picks[i]]);
  const lost = !a.found && b.found < 3 || Math.max(...sure) < 0.3;

  const guesses = el("div", "", "guess");
  picks.forEach((c, i) => {
    const right = el("div");
    right.style.setProperty("--c", colors[i]);
    const bar = el("i");
    bar.style.width = Math.max(2, sure[i] * 100) + "%";
    right.append(el("b", `${M.answers[M.labels[c]][0]}, ${Math.round(sure[i] * 100)}% sure`), bar);
    guesses.append(el("span", names[i]), right);
  });
  const said = el("div", "", "said");
  let verdict;
  if (lost) {
    verdict = "Neither model is sure what you mean.";
    said.append(answerBlock("none", "#5663b8"));
  } else if (picks[0] === picks[1]) {
    verdict = "They agree.";
    said.append(answerBlock(M.labels[picks[0]], "#cfc4ff"));
  } else {
    verdict = "They disagree, so here are both answers.";
    picks.forEach((c, i) => said.append(answerBlock(M.labels[c], colors[i])));
  }
  reply.replaceChildren(el("p", `“${q}” ${verdict}`, "verdict"), guesses, said);
}
document.getElementById("ask").addEventListener("submit", (e) => {
  e.preventDefault();
  if (input.value.trim()) ask(input.value.trim());
});
for (const q of ["Has she run A/B tests?", "Tell me about the bus project", "Why should we hire her?", "Can she lead a team?"]) {
  const b = el("button", q);
  b.type = "button";
  b.addEventListener("click", () => { input.value = q; ask(q); });
  document.getElementById("chips").append(b);
}
ask("Has she run A/B tests?");

// Basket demo: item-item similarity from data/basket.json?v=9ddfdd78
fetch("data/basket.json?v=9ddfdd78").then((r) => r.json()).then(({ names, near }) => {
  const shelf = document.getElementById("shelf");
  const next = document.getElementById("next");
  const find = document.getElementById("find");
  const basket = new Set([0, 2]);
  const toggle = (i) => { basket.has(i) ? basket.delete(i) : basket.add(i); draw(); };

  function draw() {
    const q = find.value.trim().toLowerCase();
    const rest = names.map((_, i) => i).filter((i) => !basket.has(i) && names[i].toLowerCase().includes(q));
    shelf.replaceChildren(...[...basket, ...rest.slice(0, innerWidth < 700 ? 7 : 12)].map((i) => {
      const b = el("button", names[i]);
      b.type = "button";
      b.setAttribute("aria-pressed", basket.has(i));
      b.addEventListener("click", () => toggle(i));
      return b;
    }));
    if (!rest.length) shelf.append(el("p", "No product has that name. Try “bag” or “tin”.", "note"));

    const score = new Map();
    for (const i of basket) for (const [j, s] of near[i]) {
      if (basket.has(j)) continue;
      const v = score.get(j) || { s: 0, why: i, top: 0 };
      v.s += s;
      if (s > v.top) { v.top = s; v.why = i; }
      score.set(j, v);
    }
    const top = [...score].sort((x, y) => y[1].s - x[1].s).slice(0, 4);
    if (!top.length) { next.replaceChildren(el("li", "Pick a product to get suggestions.")); return; }
    next.replaceChildren(...top.map(([j, v]) => {
      const li = el("li");
      const b = el("button", names[j]);
      b.type = "button";
      b.setAttribute("aria-label", `Add ${names[j]} to the basket`);
      b.addEventListener("click", () => toggle(j));
      const bar = el("i");
      bar.style.width = (v.s / top[0][1].s) * 100 + "%";
      li.append(b, bar, el("span", `Often bought by people who buy ${names[v.why].toLowerCase()}`));
      return li;
    }));
  }
  find.addEventListener("input", draw);
  draw();
});
