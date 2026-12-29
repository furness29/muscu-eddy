const defaults = [
  [
    ["Développé couché guidé", 40, 5, 10, "20 kg par côté, hors barre"],
    ["Développé incliné guidé", null, 3, 10],
    ["Pec Fly", 70, 3, 10],
    ["Extension triceps derrière la tête", null, 3, 10, "Unilatéral"],
    ["Dips assis", null, 3, 10],
    ["Crunch machine", 25, 3, 12],
  ],
  [
    ["Tirage vertical large", 54, 4, 10],
    ["Rowing unilatéral", 40, 3, 10, "Charge à confirmer"],
    ["Tractions", 0, 3, 10, "Poids du corps"],
    ["Curl haltères", 14, 3, 10, "Par bras"],
    ["Curl marteau", 18, 3, 10, "Par bras"],
    ["Curl pupitre", 30, 3, 10, "Charge à confirmer"],
  ],
  [
    ["Développé épaules pronation", 40, 3, 10, "Charge à confirmer"],
    ["Développé épaules neutre", 40, 3, 10, "Charge à confirmer"],
    [
      "Élévations latérales dégressives",
      12,
      3,
      10,
      "Puis 10 répétitions à 10 kg sans repos",
    ],
    ["Face Pull", 30, 3, 10, "Charge à confirmer"],
    ["Presse à jambes", 50, 3, 10, "Charge à confirmer"],
    ["Leg Curl assis", null, 3, 12],
    ["Mollets machine", null, 3, 15],
    ["Crunch machine", 25, 3, 12],
  ],
];
let s;
try {
  s = JSON.parse(localStorage.getItem("muscu-eddy"));
} catch {}
s = s || { groups: defaults, logs: [] };
let end = 0;
const $ = (id) => document.getElementById(id),
  g = () => +$("group").selectedIndex,
  save = () => localStorage.setItem("muscu-eddy", JSON.stringify(s)),
  esc = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
let current = 0;
function render() {
  const group = s.groups[g()];
  current = Math.max(0, Math.min(current, group.length - 1));
  $("exerciseList").hidden = !group.length;
  $("exerciseLinks").innerHTML = group
    .map(
      ([name], index) =>
        `<a href="#seance/${"ABC"[g()]}/${index + 1}" ${index === current ? 'aria-current="page"' : ""}>
       <span>${index + 1}. ${esc(name)}</span><span aria-hidden="true">›</span>
     </a>`,
    )
    .join("");
  const i = current;
  const x = group[i];
  if (!x) {
    $("main").innerHTML =
      "<article><h2>Ta séance est vide</h2><p>Ajoute un exercice pour commencer.</p></article>";
    return;
  }
  const logs = s.logs.filter((entry) => entry.name === x[0]);
  const today = todayLogs(x[0], g());
  const todayKey = dayKey(new Date());
  const previous = logs
    .filter(
      (entry) =>
        dayKey(entry.date) !== todayKey &&
        (entry.group === g() || entry.group == null),
    )
    .at(-1);
  const max = logs.length ? Math.max(...logs.map((entry) => entry.kg)) : null;
  const manual = Object.prototype.hasOwnProperty.call(s.records ?? {}, x[0])
    ? s.records[x[0]]
    : undefined;
  const record = Math.max(
    0,
    manual ?? 0,
    ...logs.filter((entry) => entry.reps === 1).map((entry) => entry.kg),
  );
  const estimates = logs
    .filter((entry) => entry.reps >= 2 && entry.reps <= 10)
    .map((entry) => entry.kg * (1 + entry.reps / 30));
  if (x[1] != null && x[3] >= 2 && x[3] <= 10)
    estimates.push(x[1] * (1 + x[3] / 30));
  const estimate = estimates.length ? Math.max(...estimates) : null;
  $("main").innerHTML = `
    <article class="exercise-card">
      <header class="exercise-heading">
        <div class="exercise-title">
          <p class="eyebrow">Exercice ${i + 1} sur ${group.length}</p>
          <h2 tabindex="-1">${esc(x[0])}</h2>
          ${x[4] ? `<p class="exercise-note">${esc(x[4])}</p>` : ""}
        </div>
        <div class="hero">${exerciseArt(x[0])}</div>
      </header>
      <div class="exercise-summary">
        <small>Séance précédente</small>
        <p class="performance">${
          previous
            ? `${esc(previous.kg)} kg × ${esc(previous.reps)}`
            : "Aucune série"
        }</p>
      </div>
      <div class="workout">
        <div class="section-heading"><h3>Mes séries</h3><span data-series-count>${today.length} / ${x[2]}</span></div>
        <progress aria-label="Séries validées" max="${x[2]}" value="${today.length}"></progress>
        <div class="controls">${[
          ["Charge", 1, 0.5, 0, "kg"],
          ["Répétitions", 3, 1, 1, "rép."],
        ]
          .map(([label, key, step, min, unit]) =>
            stepper(i, key, label, x[key] ?? "", step, min, unit),
          )
          .join("")}</div>
        <button class="go" onclick="log(${i})">✓ Valider une série</button>
        ${
          today.length
            ? `<div class="set-list">${today
                .map(
                  (entry, k) => `
          <div class="set-row"><span><strong>Série ${k + 1}</strong><small>${esc(entry.kg)} kg × ${esc(entry.reps)} rép.</small></span>
          <button onclick="undoAt(${i},${k})" aria-label="Annuler la série ${k + 1}">Annuler</button></div>`,
                )
                .join("")}</div>`
            : ""
        }
        <details><summary>Objectif de séries et durée du repos</summary>
          <div class="controls">${stepper(i, 2, "Séries prévues", x[2], 1, 1, "")}
          ${stepper(i, 5, "Repos", x[5] ?? 90, 5, 0, "s")}</div>
        </details>
      </div>
      <div class="pager" aria-label="Navigation entre exercices">
        <button onclick="move(-1)" ${i === 0 ? "disabled" : ""}>‹ Précédent</button>
        <button onclick="${i + 1 === group.length ? "finish()" : "move(1)"}">${i + 1 === group.length ? "Terminer" : "Suivant ›"}</button>
      </div>
      <details class="exercise-history"><summary>Historique, records et options</summary>
        <p>Charge maximale · ${max === null ? "—" : max + " kg"}<br>
        Record 1 répétition · ${record ? record + " kg" : "—"}<br>
        1RM estimé · ${estimate === null ? "—" : estimate.toFixed(1) + " kg"}</p>
        ${stepper(i, "record", "Record manuel", manual ?? "", 0.5, 0, "kg")}
        ${
          logs.length > 1
            ? chart(
                logs
                  .slice(-20)
                  .map((entry) => ({ d: dayKey(entry.date), v: entry.kg })),
                "kg",
              )
            : ""
        }
        <button onclick="historyFor(${i})">Voir l’historique</button>
        <button onclick="removeEx(${i})">Supprimer l’exercice</button>
      </details>
    </article>`;
}
function edit(i, j, v) {
  let n = Number(String(v).replace(",", "."));
  if (v === "" && j === 1) n = null;
  else if (!Number.isFinite(n) || n < (j === 2 || j === 3 ? 1 : 0)) return;
  s.groups[g()][i][j] = n;
  save();
}
function log(i) {
  let x = s.groups[g()][i];
  if (x[1] == null || !Number.isFinite(x[1]) || x[1] < 0 || !x[3])
    return alert("Renseigne la charge et les répétitions.");
  let entry = {
    name: x[0],
    kg: x[1],
    reps: x[3],
    date: new Date().toISOString(),
    group: g(),
  };
  s.logs.push(entry);
  save();
  render();
  if ((x[5] ?? 90) > 0) startRest(x[5] ?? 90, x[0], entry);
}
function todayLogs(name, group) {
  return s.logs.filter(
    (a) =>
      a.name === name &&
      dayKey(a.date) === dayKey(new Date()) &&
      (a.group === group || a.group == null),
  );
}
function undoEntry(entry) {
  let index = s.logs.indexOf(entry);
  if (index < 0) return;
  s.logs.splice(index, 1);
  if (entry.group != null) {
    let day = dayKey(entry.date);
    if (
      !s.logs.some(
        (a) =>
          dayKey(a.date) === day &&
          (a.group === entry.group ||
            (a.group == null &&
              s.groups[entry.group].some((x) => x[0] === a.name))),
      )
    )
      s.sessions = s.sessions.filter(
        (a) => !(a.day === day && a.group === entry.group && a.inferred),
      );
  }
  save();
  render();
}
function undoAt(i, k) {
  let entry = todayLogs(s.groups[g()][i][0], g())[k];
  if (entry && confirm("Annuler cette série ?")) undoEntry(entry);
}
function historyFor(i) {
  alert(
    s.logs
      .filter((a) => a.name === s.groups[g()][i][0])
      .slice(-30)
      .map(
        (a) =>
          new Date(a.date).toLocaleDateString("fr-FR") +
          " : " +
          a.kg +
          " kg × " +
          a.reps,
      )
      .join("\n") || "Aucune série",
  );
}
function add() {
  let n = prompt("Nom de l’exercice");
  if (n) {
    s.groups[g()].push([n, null, 3, 10, "", 90]);
    save();
    openExercise(g(), s.groups[g()].length - 1, true);
  }
}
function removeEx(i) {
  if (confirm("Supprimer cet exercice ?")) {
    s.groups[g()].splice(i, 1);
    save();
    openExercise(g(), current);
  }
}
function backup() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
  a.download = "muscu-eddy-sauvegarde.json";
  a.click();
}
async function restore(e) {
  try {
    let v = JSON.parse(await e.files[0].text());
    if (
      !Array.isArray(v.groups) ||
      v.groups.length !== 3 ||
      !v.groups.every(
        (group) =>
          Array.isArray(group) &&
          group.every(
            (exercise) =>
              Array.isArray(exercise) &&
              typeof exercise[0] === "string" &&
              (exercise[1] == null || Number.isFinite(exercise[1])) &&
              Number.isFinite(exercise[2]) &&
              Number.isFinite(exercise[3]) &&
              (exercise[5] == null || Number.isFinite(exercise[5])),
          ),
      ) ||
      !Array.isArray(v.logs) ||
      !v.logs.every(
        (log) =>
          log &&
          typeof log.name === "string" &&
          Number.isFinite(log.kg) &&
          Number.isFinite(log.reps) &&
          Number.isFinite(Date.parse(log.date)) &&
          (log.group == null || [0, 1, 2].includes(log.group)),
      ) ||
      [v.sessions, v.goals, v.weights].some(
        (entries) => entries != null && !Array.isArray(entries),
      )
    )
      throw Error();
    if (confirm("Remplacer les données actuelles ?")) {
      s = v;
      exercise = "";
      initializeData();
      openExercise(0, 0);
    }
  } catch {
    alert("Fichier invalide");
  } finally {
    e.value = "";
  }
}
const colors = ["#ffac72", "#5eead4", "#c5adff"],
  names = ["Pectoraux / Triceps", "Dos / Biceps", "Épaules / Jambes"];
let page = "training",
  month = new Date(),
  selectedDay = "",
  period = 90,
  metric = "kg",
  exercise = "";
const dayKey = (d) => {
  let x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
function initializeData() {
  s.sessions = s.sessions || [];
  s.goals = s.goals || [];
  s.weights = s.weights || [];
  let old = new Map();
  for (let l of s.logs) {
    let k =
      l.group ?? s.groups.findIndex((a) => a.some((x) => x[0] === l.name));
    if (k < 0) continue;
    let d = dayKey(l.date);
    old.set(d + "-" + k, { day: d, group: k, inferred: true });
  }
  for (let a of old.values())
    if (
      !s.sessions.some((b) => b.day === a.day && b.group === a.group) &&
      a.day !== dayKey(new Date())
    )
      s.sessions.push(a);
  save();
}
const routes = {
  training: "seance",
  calendar: "calendrier",
  progress: "progression",
  goals: "trophees",
  muscles: "muscles",
};

function openExercise(group, index, focus = false) {
  const length = s.groups[group].length;
  const next = Math.max(0, Math.min(index, length - 1));
  navigate(`#seance/${"ABC"[group]}/${next + 1}`, focus);
}

function navigate(hash, focus = false) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  renderRoute(focus);
  if (!focus) window.scrollTo(0, 0);
}

function renderRoute(focus = false) {
  const parts = location.hash.slice(1).split("/");
  const destination =
    Object.keys(routes).find((key) => routes[key] === parts[0]) ?? "training";
  if (destination === "training") {
    $("group").selectedIndex = Math.max(0, ["A", "B", "C"].indexOf(parts[1]));
    current = /^\d+$/.test(parts[2]) ? Number(parts[2]) - 1 : 0;
    render();
    const canonical = `#seance/${"ABC"[g()]}/${current + 1}`;
    if (location.hash !== canonical) history.replaceState(null, "", canonical);
  }
  view(destination);
  if (destination === "training" && focus) {
    $("exerciseList").open = false;
    $("main").querySelector("h2")?.focus({ preventScroll: true });
    $("main").scrollIntoView({ block: "start" });
  }
}

function view(destination) {
  page = destination;
  for (const button of document.querySelectorAll("nav button")) {
    if (button.dataset.page === page)
      button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  for (const [index, button] of [...$("choices").children].entries()) {
    button.setAttribute("aria-pressed", String(index === g()));
  }
  document.body.style.setProperty("--accent", colors[g()]);
  document.body.dataset.program = "abc"[g()];
  $("training").hidden = page !== "training";
  $("choices").hidden = page !== "training";
  $("panel").hidden = page === "training";
  if (page !== "training") draw();
}

window.addEventListener("popstate", () => {
  closeRest();
  renderRoute();
});
$("choices").innerHTML = names
  .map(
    (name, i) => `
  <button aria-label="Séance ${"ABC"[i]} · ${name}" onclick="openExercise(${i},0)">
    <span class="program-letter" aria-hidden="true">${"ABC"[i]}</span>
    <strong>${name.replace(" / ", " · ")}</strong>
  </button>`,
  )
  .join("");
$("exerciseLinks").addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return;
  event.preventDefault();
  navigate(link.hash, true);
});
function finish() {
  let d = dayKey(new Date());
  if (
    !s.logs.some(
      (l) =>
        dayKey(l.date) === d &&
        (l.group === g() ||
          (l.group == null && s.groups[g()].some((x) => x[0] === l.name))),
    )
  )
    return alert("Valide au moins une série avant de terminer.");
  if (!s.sessions.some((a) => a.day === d && a.group === g())) {
    s.sessions.push({ day: d, group: g() });
    save();
    alert("Séance enregistrée !");
  }
  selectedDay = d;
  month = new Date();
  navigate("#calendrier");
}
function shift(n) {
  month = new Date(month.getFullYear(), month.getMonth() + n, 1);
  draw();
}
function addPast() {
  let d = $("pastDate").value,
    k = +$("pastGroup").value;
  if (!d || d > dayKey(new Date()))
    return alert("Choisis une date passée ou actuelle.");
  if (!s.sessions.some((a) => a.day === d && a.group === k))
    s.sessions.push({ day: d, group: k });
  save();
  selectedDay = d;
  month = new Date(d + "T12:00:00");
  draw();
}
function chart(rows, unit) {
  if (!rows.length) return "<p>Aucune donnée sur cette période.</p>";
  let vals = rows.map((x) => x.v),
    lo = Math.min(...vals),
    hi = Math.max(...vals),
    points = rows.map((x, i) => [
      35 + (i * 255) / Math.max(1, rows.length - 1),
      110 - (85 * (x.v - lo)) / (hi - lo || 1),
    ]);
  return `<svg viewBox="0 0 320 145" role="img" aria-label="Graphique de progression"><path d="M35 15V115H300" stroke="#64748b" fill="none"/><text x="0" y="20" fill="white" font-size="10">${hi.toFixed(1)}</text><text x="0" y="115" fill="white" font-size="10">${lo.toFixed(1)}</text><polyline points="${points.map((x) => x.join(",")).join(" ")}" fill="none" stroke="${colors[g()]}" stroke-width="3"/>${points.map((x) => `<circle cx="${x[0]}" cy="${x[1]}" r="3" fill="white"/>`).join("")}<text x="35" y="135" fill="white" font-size="10">${rows[0].d.slice(5)}</text><text x="260" y="135" fill="white" font-size="10">${rows.at(-1).d.slice(5)}</text></svg><p>${vals.at(-1).toFixed(1)} ${unit} · évolution ${lo === 0 ? "—" : (((vals.at(-1) - vals[0]) / Math.abs(vals[0] || 1)) * 100).toFixed(1) + " %"}</p>`;
}
function draw() {
  let h = "";
  if (page === "calendar") {
    let y = month.getFullYear(),
      m = month.getMonth(),
      prefix = `${y}-${String(m + 1).padStart(2, "0")}`,
      a = s.sessions.filter((x) => x.day.startsWith(prefix));
    h = `<article><button onclick="shift(-1)">‹</button> <b>${month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</b> <button onclick="shift(1)">›</button><div class="calendar">${["L", "M", "M", "J", "V", "S", "D"].map((x) => `<small>${x}</small>`).join("")}${"<span></span>".repeat((new Date(y, m, 1).getDay() + 6) % 7)}${Array.from(
      { length: new Date(y, m + 1, 0).getDate() },
      (_, i) => {
        let d = prefix + "-" + String(i + 1).padStart(2, "0"),
          v = a.filter((x) => x.day === d),
          c = v.map((x) => colors[x.group]);
        return `<button style="background:${c.length > 1 ? "linear-gradient(135deg," + c.join(",") + ")" : c[0] || "#b6c2b5"};outline:${d === selectedDay ? "2px solid white" : "none"}" onclick="selectedDay='${d}';draw()">${i + 1}</button>`;
      },
    ).join(
      "",
    )}</div><p>${a.length} séances ce mois · ${s.sessions.filter((x) => x.day.startsWith(String(y))).length} cette année</p></article><article><b>${selectedDay || "Choisis une date"}</b>${s.sessions
      .filter((x) => x.day === selectedDay)
      .map(
        (x) =>
          `<p style="color:${colors[x.group]}">${names[x.group]}${x.inferred ? " (historique)" : ""}</p>`,
      )
      .join("")}${s.logs
      .filter((x) => dayKey(x.date) === selectedDay)
      .map((x) => `<small>${esc(x.name)} : ${x.kg} kg × ${x.reps}</small><br>`)
      .join(
        "",
      )}</article><article><b>Ajouter une ancienne séance</b><p><input id="pastDate" type="date" style="width:auto"><select id="pastGroup">${names.map((n, i) => `<option value="${i}">${n}</option>`).join("")}</select><button onclick="addPast()">Ajouter</button></p></article>`;
  }
  if (page === "progress") {
    let ex = [
      ...new Set([
        ...s.groups.flat().map((x) => x[0]),
        ...s.logs.map((x) => x.name),
      ]),
    ];
    exercise = ex.includes(exercise) ? exercise : ex[0];
    let cutoff = dayKey(new Date(Date.now() - period * 86400000)),
      map = {};
    for (let l of s.logs.filter(
      (x) => x.name === exercise && dayKey(x.date) >= cutoff,
    )) {
      let v =
        metric === "reps"
          ? l.reps
          : metric === "1rm"
            ? l.reps <= 10
              ? l.kg * (1 + (l.reps === 1 ? 0 : l.reps) / 30)
              : null
            : l.kg;
      if (v !== null) {
        let d = dayKey(l.date);
        map[d] = Math.max(map[d] ?? 0, v);
      }
    }
    let rows = Object.keys(map)
      .sort()
      .map((d) => ({ d, v: map[d] }));
    h = `<article><h2>Progression</h2><select onchange="exercise=this.value;draw()">${ex.map((n) => `<option ${n === exercise ? "selected" : ""}>${esc(n)}</option>`).join("")}</select><p><select onchange="metric=this.value;draw()">${[
      ["kg", "Charge"],
      ["reps", "Répétitions"],
      ["1rm", "1RM estimé"],
    ]
      .map(
        ([v, n]) =>
          `<option value="${v}" ${v === metric ? "selected" : ""}>${n}</option>`,
      )
      .join(
        "",
      )}</select><select onchange="period=+this.value;draw()">${[30, 90, 180, 365].map((v) => `<option ${v === period ? "selected" : ""} value="${v}">${v} jours</option>`).join("")}</select></p>${chart(rows, metric === "reps" ? "rép." : "kg")}<p>Record manuel : ${s.records?.[exercise] ?? "—"} kg</p></article>`;
  }
  if (page === "goals") {
    let count = s.sessions.length;
    h = `<article><h2>Mes trophées</h2>${[1, 10, 25, 50, 100].map((n) => `<p>${count >= n ? "🏆" : "🔒"} ${n} séance${n > 1 ? "s" : ""} · ${Math.min(count, n)}/${n}</p>`).join("")}</article><article><h2>Mes objectifs</h2>${s.goals
      .map((a, i) => {
        let v = Math.max(
          0,
          ...s.logs
            .filter((l) => l.name === a.name)
            .map((l) => (a.metric === "reps" ? l.reps : l.kg)),
        );
        return `<p>${esc(a.name)} · ${v}/${a.target} ${a.metric === "reps" ? "rép." : "kg"} ${v >= a.target ? "🏆" : ""}<progress max="${a.target}" value="${v}"></progress><button onclick="s.goals.splice(${i},1);save();draw()">Retirer</button></p>`;
      })
      .join(
        "",
      )}<select id="goalEx">${[...new Set(s.groups.flat().map((x) => x[0]))].map((n) => `<option>${esc(n)}</option>`).join("")}</select><select id="goalMetric"><option value="kg">Charge</option><option value="reps">Répétitions</option></select><input id="goalTarget" type="number" min="1" placeholder="Objectif"><button onclick="addGoal()">Ajouter</button></article>`;
  }
  if (page === "muscles") h = muscleMap();
  $("panel").innerHTML = h;
}
function addGoal() {
  let v = +$("goalTarget").value;
  if (!(v > 0)) return;
  s.goals.push({
    name: $("goalEx").value,
    metric: $("goalMetric").value,
    target: v,
  });
  save();
  draw();
}
function muscleInfo(k) {
  let a = s.sessions
    .filter((x) => x.group === k)
    .sort((a, b) => b.day.localeCompare(a.day));
  $("muscleInfo").innerHTML =
    `<b>${names[k]}</b><p>Dernière séance : ${a[0]?.day || "aucune"}</p><p>${s.groups[k].map((x) => esc(x[0])).join(" · ")}</p>`;
}
function muscleMap() {
  let shapes = [
    ["M3 52 Q18 43 32 56 L29 78 Q16 86 3 76Z", 0],
    ["M34 53 Q49 48 52 68 L43 81 30 68Z", 2],
    ["M44 81 Q55 73 58 89 L63 113 Q55 120 48 110Z", 1],
    ["M49 117 Q59 114 64 120 L70 149 62 153Z", -1],
    ["M3 82 Q16 79 23 85 L20 100 3 98Z", -1],
    ["M3 102 L20 103 17 118 3 118Z", -1],
    ["M3 122 L19 121 25 139 4 144Z", -1],
    ["M4 149 Q22 139 28 151 L26 184 15 199 5 188Z", 2],
    ["M5 204 Q17 194 24 207 L19 239 8 245Z", 2],
  ];
  let back = [
    ["M3 48 L28 54 19 76 3 80Z", 1],
    ["M3 84 Q17 72 30 79 L23 111 5 126Z", 1],
    ["M34 53 Q49 48 52 68 L43 81 30 68Z", 2],
    ["M44 81 Q55 73 58 89 L63 113 Q55 120 48 110Z", 0],
    ...shapes.slice(3, 4),
    ["M3 130 Q18 120 26 140 L23 151 3 155Z", 2],
    ...shapes.slice(7),
  ];
  return `<article><h2>Carte musculaire</h2><svg viewBox="0 0 340 290"><defs><linearGradient id="skin"><stop stop-color="#9ba5b5"/><stop offset=".5" stop-color="#465467"/><stop offset="1" stop-color="#78869a"/></linearGradient>${colors.map((c, i) => `<linearGradient id="m${i}" x2="1" y2="1"><stop stop-color="${c}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="#172234"/></linearGradient>`).join("")}</defs>${[85, 255].map((x, i) => `<g transform="translate(${x},5)" stroke="#101827" stroke-width="1.5"><ellipse cx="0" cy="24" rx="17" ry="22" fill="url(#skin)"/><path d="M-10 42 L-34 51 -49 63 -63 113 -73 155 -65 172 -56 156 -43 119 -30 88 -24 125 -30 154 -27 188 -22 207 -20 246 -26 257 -5 257 0 180 5 257 26 257 20 246 22 207 27 188 30 154 24 125 30 88 43 119 56 156 65 172 73 155 63 113 49 63 34 51 10 42Z" fill="url(#skin)"/>${[-1, 1].map((s) => `<g transform="scale(${s},1)">${(i ? back : shapes).map(([d, k]) => `<path d="${d}" fill="${k < 0 ? "url(#skin)" : `url(#m${k})`}" ${k >= 0 ? `onclick="muscleInfo(${k})" style="cursor:pointer"` : ""}/>`).join("")}</g>`).join("")}</g><text x="${x}" y="282" fill="white" text-anchor="middle" font-size="12">${i ? "DOS" : "FACE"}</text>`).join("")}</svg>${names.map((n, k) => `<button style="background:${colors[k]}" onclick="muscleInfo(${k})">${n}</button>`).join("")}<div id="muscleInfo">Sélectionne un groupe musculaire.</div><small>Schéma stylisé, pas une mesure de récupération.</small></article>`;
}

function stepper(i, j, label, value, step, min, unit) {
  return `<div class="stepper" data-i="${i}" data-j="${j}" data-step="${step}" data-min="${min}"><label>${label}</label><div><button type="button" data-dir="-1" aria-label="Diminuer ${label}">−</button><input aria-label="${label}" inputmode="${step === 0.5 ? "decimal" : "numeric"}" value="${esc(String(value).replace(".", ","))}"><small>${unit}</small><button type="button" data-dir="1" aria-label="Augmenter ${label}">+</button></div></div>`;
}
let holdTimer,
  held = null;
function commitStep(el) {
  let i = +el.dataset.i,
    j = el.dataset.j,
    input = el.querySelector("input"),
    v = input.value.trim().replace(",", "."),
    n = Number(v),
    min = +el.dataset.min;
  if (v === "" && (j === "record" || j === "1")) {
    if (j === "record") {
      if (s.records) delete s.records[s.groups[g()][i][0]];
      save();
    } else edit(i, 1, "");
    return;
  }
  if (!Number.isFinite(n) || v === "") {
    input.value = String(
      j === "record"
        ? (s.records?.[s.groups[g()][i][0]] ?? "")
        : (s.groups[g()][i][+j] ?? 90),
    ).replace(".", ",");
    return;
  }
  n = Math.max(min, n);
  if (j === "2" || j === "3" || j === "5") n = Math.round(n);
  input.value = String(n).replace(".", ",");
  if (j === "record") {
    s.records = s.records || {};
    Object.defineProperty(s.records, s.groups[g()][i][0], {
      value: n,
      enumerable: true,
      writable: true,
      configurable: true,
    });
    save();
  } else edit(i, +j, n);
  if (j === "2") {
    const article = el.closest("article");
    const x = s.groups[g()][i];
    const count = todayLogs(x[0], g()).length;
    article.querySelector("[data-series-count]").textContent =
      count + " / " + x[2];
    article.querySelector("progress").max = x[2];
    article.querySelector("progress").value = count;
  }
}
function bump(b) {
  let el = b.closest(".stepper"),
    input = el.querySelector("input"),
    n = Number(input.value.replace(",", "."));
  input.value = String(
    Math.max(
      +el.dataset.min,
      Math.round(
        ((Number.isFinite(n) ? n : 0) + +b.dataset.dir * +el.dataset.step) *
          100,
      ) / 100,
    ),
  ).replace(".", ",");
  commitStep(el);
}
function stopHold() {
  clearTimeout(holdTimer);
  held = null;
}
document.addEventListener("pointerdown", (e) => {
  let b = e.target.closest(".stepper button");
  if (!b) return;
  e.preventDefault();
  stopHold();
  held = b;
  try {
    b.setPointerCapture(e.pointerId);
  } catch (_) {}
  bump(b);
  let start = Date.now();
  function repeat() {
    if (held !== b) return;
    bump(b);
    let t = Date.now() - start;
    holdTimer = setTimeout(repeat, t > 2000 ? 45 : t > 1000 ? 95 : 180);
  }
  holdTimer = setTimeout(repeat, 400);
});
for (let event of ["pointerup", "pointercancel", "lostpointercapture"])
  document.addEventListener(event, stopHold);
window.addEventListener("blur", stopHold);
document.addEventListener("contextmenu", (e) => {
  if (e.target.closest(".stepper button")) e.preventDefault();
});
document.addEventListener("click", (e) => {
  let b = e.target.closest(".stepper button");
  if (b && e.detail === 0 && held !== b) bump(b);
});
document.addEventListener("change", (e) => {
  let el = e.target.closest(".stepper");
  if (el) commitStep(el);
});
function move(n) {
  openExercise(g(), current + n, true);
}
function exerciseArt(name) {
  let n = name.toLowerCase(),
    zone = /crunch/.test(n)
      ? "core"
      : /presse|leg curl|mollet/.test(n)
        ? "legs"
        : /curl|traction|tirage|rowing/.test(n)
          ? "arms"
          : /épaule|latérale|face pull/.test(n)
            ? "shoulders"
            : /triceps|dips/.test(n)
              ? "arms"
              : "chest";
  let c = "var(--accent)";
  return `<svg viewBox="90 0 140 155" role="img" aria-label="Schéma stylisé du groupe musculaire"><defs><linearGradient id="metal"><stop stop-color="#a9b5c5"/><stop offset="1" stop-color="#344154"/></linearGradient></defs><g transform="translate(160 4)" fill="url(#metal)" stroke="#101827" stroke-width="2"><ellipse cy="16" rx="12" ry="14"/><path d="M-8 29 L-28 35 -42 48 -54 88 -47 94 -32 66 -25 53 -19 83 -23 105 -17 143 -5 143 0 108 5 143 17 143 23 105 19 83 25 53 32 66 47 94 54 88 42 48 28 35 8 29Z"/>${[-1, 1].map((k) => `<g transform="scale(${k} 1)"><path fill="${zone === "chest" ? c : "#66758a"}" d="M2 36 Q19 31 25 43 L19 57 2 54Z"/><path fill="${zone === "shoulders" ? c : "#66758a"}" d="M26 35 Q40 38 41 50 L31 57 23 46Z"/><path fill="${zone === "arms" ? c : "#66758a"}" d="M34 57 L42 52 49 75 40 79Z"/><path fill="${zone === "core" ? c : "#66758a"}" d="M2 59 L15 59 12 82 2 85Z"/><path fill="${zone === "legs" ? c : "#66758a"}" d="M3 91 L19 87 18 111 10 135 5 112Z"/></g>`).join("")}</g></svg><span>ZONE MUSCULAIRE · ${zone === "chest" ? "PECTORAUX" : zone === "legs" ? "JAMBES" : zone === "core" ? "ABDOMINAUX" : zone === "shoulders" ? "ÉPAULES" : "BRAS / DOS"}</span>`;
}
const restScreen = $("restScreen");
let restEntry = null;
let restDuration = 0;
let restLock = null;
let restGeneration = 0;
let pendingWakeLock = false;
let restCompact = false;
let restPosition = null;
let restGesture = null;

async function keepRestAwake() {
  if (
    !navigator.wakeLock ||
    document.hidden ||
    !restScreen.open ||
    end <= Date.now() ||
    restLock ||
    pendingWakeLock
  )
    return;
  const generation = restGeneration;
  pendingWakeLock = true;
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (
      generation !== restGeneration ||
      !restScreen.open ||
      end <= Date.now()
    ) {
      await lock.release();
      return;
    }
    restLock = lock;
    lock.addEventListener("release", () => {
      if (restLock === lock) restLock = null;
    });
  } catch {
    // The browser may deny a screen wake lock in the background or to save power.
  } finally {
    pendingWakeLock = false;
    if (generation !== restGeneration) keepRestAwake();
  }
}

function releaseRestLock() {
  if (!restLock) return;
  const lock = restLock;
  restLock = null;
  lock.release().catch(() => {});
}

function restBounds() {
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft || 0;
  const top = viewport?.offsetTop || 0;
  const width = viewport?.width || window.innerWidth;
  const height = viewport?.height || window.innerHeight;
  const style = getComputedStyle(restScreen);
  const safe = (side) => Number.parseFloat(style.getPropertyValue("--rest-safe-" + side)) || 0;
  return {
    left: left + Math.max(10, safe("left")),
    top: top + Math.max(10, safe("top")),
    right: left + width - Math.max(10, safe("right")),
    bottom: top + height - Math.max(10, safe("bottom")),
  };
}

function placeRest(x, y) {
  if (!restCompact || !restScreen.open) return;
  const bounds = restBounds();
  const rect = restScreen.getBoundingClientRect();
  const maxX = Math.max(bounds.left, bounds.right - rect.width);
  const maxY = Math.max(bounds.top, bounds.bottom - rect.height);
  const left = Math.min(maxX, Math.max(bounds.left, x ?? maxX));
  const top = Math.min(maxY, Math.max(bounds.top, y ?? maxY));
  restPosition = { x: left, y: top };
  restScreen.style.left = left + "px";
  restScreen.style.top = top + "px";
}

function openRestView() {
  restScreen.classList.toggle("compact", restCompact);
  document.body.classList.toggle("rest-open", !restCompact);
  const toggle = $("restToggle");
  const label = restCompact ? "Agrandir le chronomètre" : "Réduire le chronomètre";
  toggle.textContent = restCompact ? "⤢" : "−";
  toggle.setAttribute("aria-label", label);
  toggle.title = label;
  if (restCompact) {
    if (!restScreen.open) restScreen.show();
    placeRest(restPosition?.x, restPosition?.y);
  } else {
    restScreen.style.removeProperty("left");
    restScreen.style.removeProperty("top");
    if (!restScreen.open) restScreen.showModal();
  }
}

function toggleRestView(point) {
  if (!restScreen.open) return;
  restScreen.close();
  restCompact = !restCompact;
  openRestView();
  if (restCompact && point) {
    const rect = restScreen.getBoundingClientRect();
    placeRest(point.x - rect.width / 2, point.y - 22);
  }
  $("restToggle").focus({ preventScroll: true });
}

function startRest(seconds, name, entry) {
  restEntry = entry;
  restGeneration++;
  restDuration = seconds * 1000;
  end = Date.now() + restDuration;
  $("restInfo").textContent = name;
  $("restSeriesCount").textContent = String(todayLogs(name, entry.group).length);
  openRestView();
  if (!restCompact) $("restSkip").focus({ preventScroll: true });
  updateRest();
  keepRestAwake();
}

function closeRest() {
  if (!restScreen.open) return;
  restEntry = null;
  restGeneration++;
  end = 0;
  restScreen.close();
  document.body.classList.remove("rest-open");
  releaseRestLock();
  $("main").querySelector(".go")?.focus({ preventScroll: true });
}

function adjustRest(seconds) {
  const now = Date.now();
  const remaining = Math.max(0, end - now) + seconds * 1000;
  end = now + Math.max(0, remaining);
  restDuration = Math.max(restDuration, remaining);
  updateRest();
  keepRestAwake();
}

function updateRest() {
  if (!restScreen.open) return;
  const remaining = Math.max(0, end - Date.now());
  const seconds = Math.ceil(remaining / 1000);
  const warning = seconds > 0 && seconds <= 8;
  const finished = seconds === 0;
  restScreen.classList.toggle("warning", warning);
  restScreen.classList.toggle("finished", finished);
  restScreen.style.setProperty(
    "--warning-intensity",
    warning ? String(0.28 + (8 - seconds) * 0.09) : "0",
  );
  $("restClock").textContent =
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0");
  $("restBar").style.width = (100 * remaining) / restDuration + "%";
  const status = finished
    ? "Repos terminé"
    : warning
      ? "Prépare-toi"
      : "Temps de repos";
  if ($("restStatus").textContent !== status)
    $("restStatus").textContent = status;
  $("restSkip").textContent = finished
    ? "Revenir à l’exercice"
    : "Passer le repos";
  $("restLess").disabled = finished;
  if (finished) releaseRestLock();
}

$("restToggle").addEventListener("click", () => toggleRestView());
restScreen.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
  const rect = restScreen.getBoundingClientRect();
  restGesture = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
  restScreen.setPointerCapture(event.pointerId);
});
restScreen.addEventListener("pointermove", (event) => {
  if (!restGesture || event.pointerId !== restGesture.id || !restCompact) return;
  placeRest(restGesture.left + event.clientX - restGesture.x,
    restGesture.top + event.clientY - restGesture.y);
});
restScreen.addEventListener("pointerup", (event) => {
  if (!restGesture || event.pointerId !== restGesture.id) return;
  const gesture = restGesture;
  restGesture = null;
  if (!restCompact && event.clientY - gesture.y > 55 &&
      Math.abs(event.clientX - gesture.x) < (event.clientY - gesture.y) * 1.6) {
    toggleRestView({ x: event.clientX, y: event.clientY });
  }
});
restScreen.addEventListener("pointercancel", () => { restGesture = null; });
restScreen.addEventListener("lostpointercapture", () => { restGesture = null; });
const fitRest = () => placeRest(restPosition?.x, restPosition?.y);
window.addEventListener("resize", fitRest);
window.visualViewport?.addEventListener("resize", fitRest);
window.visualViewport?.addEventListener("scroll", fitRest);

$("restSkip").addEventListener("click", closeRest);
$("restLess").addEventListener("click", () => adjustRest(-15));
$("restMore").addEventListener("click", () => adjustRest(15));
$("restUndo").addEventListener("click", () => {
  const entry = restEntry;
  closeRest();
  undoEntry(entry);
  $("main").querySelector(".go")?.focus({ preventScroll: true });
});
restScreen.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeRest();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    updateRest();
    keepRestAwake();
  }
});
setInterval(updateRest, 150);
initializeData();
renderRoute();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("sw.js").catch(() => {});
