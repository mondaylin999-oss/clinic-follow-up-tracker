const stats = document.getElementById("stats");
const assistant = document.getElementById("assistant");
const queue = document.getElementById("queue");
const visitList = document.getElementById("visitList");
const visitSelect = document.getElementById("visitSelect");
const selectedVisitDetail = document.getElementById("selectedVisitDetail");
const patientSelect = document.getElementById("patientSelect");
const statusFilter = document.getElementById("statusFilter");
const closeForm = document.getElementById("closeForm");
const addForm = document.getElementById("addForm");
const closeStatus = document.getElementById("closeStatus");
const addStatus = document.getElementById("addStatus");
const resetBtn = document.getElementById("resetBtn");

let state = null;
let selectedVisitId = "";

async function api(path, options) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function initials(name) {
  return String(name || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function card(item, selectable) {
  const selected = selectable && item.status === "open" && item.id === selectedVisitId;
  return `
    <article class="card band-${item.priority.band}${selected ? " is-selected" : ""}" ${selectable && item.status === "open" ? `data-select="${item.id}"` : ""}>
      <div class="card-top">
        <span class="badge ${item.priority.band}">${item.priority.band}</span>
        <span class="status-pill ${item.status}">${item.status}</span>
      </div>
      <div class="card-patient">
        <span class="avatar" aria-hidden="true">${initials(item.patient.name)}</span>
        <strong>${item.reason}</strong>
      </div>
      <div class="card-meta">
        <span>${item.patient.name} · ${item.patient.condition}</span>
        <span class="due">Due ${item.dueDate}</span>
      </div>
      <div class="card-reason">${item.priority.reason}</div>
      ${item.note ? `<div class="card-note">Note: ${item.note}</div>` : ""}
    </article>
  `;
}

function render() {
  stats.innerHTML = `
    <article class="stat" data-tone="open"><span>Open</span><strong>${state.counts.open}</strong></article>
    <article class="stat" data-tone="overdue"><span>Overdue</span><strong>${state.counts.overdue}</strong></article>
    <article class="stat" data-tone="today"><span>Due today</span><strong>${state.counts.dueToday}</strong></article>
    <article class="stat" data-tone="done"><span>Completed</span><strong>${state.counts.completed}</strong></article>
  `;
  assistant.textContent = `${state.clinic.name}: ${state.assistantNote}`;
  queue.innerHTML = state.queue.length ? state.queue.map((item) => card(item, true)).join("") : `<p class="empty">No open follow-ups.</p>`;

  const open = state.followups.filter((item) => item.status === "open");
  visitSelect.innerHTML = open.map((item) => `<option value="${item.id}">${item.patient.name} — ${item.reason}</option>`).join("");
  if (selectedVisitId && open.some((item) => item.id === selectedVisitId)) {
    visitSelect.value = selectedVisitId;
  } else if (open[0]) {
    selectedVisitId = open[0].id;
    visitSelect.value = selectedVisitId;
  } else {
    selectedVisitId = "";
  }
  const selectedVisit = open.find((item) => item.id === selectedVisitId);
  selectedVisitDetail.textContent = selectedVisit
    ? `${selectedVisit.patient.name} — ${selectedVisit.reason} · due ${selectedVisit.dueDate}`
    : "No open visit to close.";
  patientSelect.innerHTML = state.patients.map((patient) => `<option value="${patient.id}">${patient.name}</option>`).join("");

  const filtered = state.followups.filter((item) => statusFilter.value === "all" || item.status === statusFilter.value);
  visitList.innerHTML = filtered.length
    ? filtered.map((item) => card(item, true)).join("")
    : `<p class="empty">No follow-ups match this filter.</p>`;
}

document.addEventListener("click", (event) => {
  const cardEl = event.target.closest("[data-select]");
  if (!cardEl) return;
  selectedVisitId = cardEl.getAttribute("data-select");
  visitSelect.value = selectedVisitId;
  closeStatus.textContent = "Visit selected. Add a note and mark it complete.";
  render();
});

async function refresh() {
  state = await api("/api/state");
  render();
}

statusFilter.addEventListener("change", render);

visitSelect.addEventListener("change", () => {
  selectedVisitId = visitSelect.value;
  render();
});

closeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!visitSelect.value) {
    closeStatus.textContent = "No open visit to close.";
    return;
  }
  try {
    state = await api(`/api/followups/${visitSelect.value}/complete`, {
      method: "POST",
      body: JSON.stringify({ note: document.getElementById("closeNote").value }),
    });
    document.getElementById("closeNote").value = "";
    selectedVisitId = "";
    closeStatus.textContent = "Follow-up marked complete in this local practice app.";
    render();
  } catch (error) {
    closeStatus.textContent = error.message;
  }
});

addForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    state = await api("/api/followups", {
      method: "POST",
      body: JSON.stringify({
        patientId: patientSelect.value,
        dueDate: document.getElementById("dueDate").value,
        reason: document.getElementById("reason").value,
        missedLastVisit: document.getElementById("missed").checked,
      }),
    });
    addForm.reset();
    addStatus.textContent = "Follow-up added to the local demo list.";
    render();
  } catch (error) {
    addStatus.textContent = error.message;
  }
});

resetBtn.addEventListener("click", async () => {
  state = await api("/api/reset", { method: "POST", body: "{}" });
  selectedVisitId = "";
  closeStatus.textContent = "Demo data restored.";
  render();
});

refresh().catch((error) => {
  stats.innerHTML = `<article class="stat"><strong>Could not load demo data</strong><span>${error.message}</span></article>`;
});
