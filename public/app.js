const stats = document.getElementById("stats");
const assistant = document.getElementById("assistant");
const queue = document.getElementById("queue");
const visitList = document.getElementById("visitList");
const visitSelect = document.getElementById("visitSelect");
const patientSelect = document.getElementById("patientSelect");
const statusFilter = document.getElementById("statusFilter");
const closeForm = document.getElementById("closeForm");
const addForm = document.getElementById("addForm");
const closeStatus = document.getElementById("closeStatus");
const addStatus = document.getElementById("addStatus");
const resetBtn = document.getElementById("resetBtn");

let state = null;

async function api(path, options) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function card(item, selectable) {
  return `
    <article class="card" ${selectable && item.status === "open" ? `data-select="${item.id}"` : ""}>
      <div><span class="badge ${item.priority.band}">${item.priority.band}</span> · ${item.patient.name}</div>
      <strong>${item.reason}</strong>
      <div class="muted">${item.patient.condition} · due ${item.dueDate} · ${item.status}</div>
      <div class="muted">${item.priority.reason}</div>
      ${item.note ? `<div class="muted">Note: ${item.note}</div>` : ""}
    </article>
  `;
}

function render() {
  stats.innerHTML = `
    <article class="stat"><span class="muted">Open</span><strong>${state.counts.open}</strong></article>
    <article class="stat"><span class="muted">Overdue</span><strong>${state.counts.overdue}</strong></article>
    <article class="stat"><span class="muted">Due today</span><strong>${state.counts.dueToday}</strong></article>
    <article class="stat"><span class="muted">Completed</span><strong>${state.counts.completed}</strong></article>
  `;
  assistant.textContent = `${state.clinic.name}: ${state.assistantNote}`;
  queue.innerHTML = state.queue.length ? state.queue.map((item) => card(item, true)).join("") : `<p class="muted">No open follow-ups.</p>`;

  const open = state.followups.filter((item) => item.status === "open");
  visitSelect.innerHTML = open.map((item) => `<option value="${item.id}">${item.patient.name} — ${item.reason}</option>`).join("");
  patientSelect.innerHTML = state.patients.map((patient) => `<option value="${patient.id}">${patient.name}</option>`).join("");

  const filtered = state.followups.filter((item) => statusFilter.value === "all" || item.status === statusFilter.value);
  visitList.innerHTML = filtered.map((item) => card(item, true)).join("");
}

document.addEventListener("click", (event) => {
  const cardEl = event.target.closest("[data-select]");
  if (!cardEl) return;
  visitSelect.value = cardEl.getAttribute("data-select");
  closeStatus.textContent = "Visit selected. Add a note and mark it complete.";
});

async function refresh() {
  state = await api("/api/state");
  render();
}

statusFilter.addEventListener("change", render);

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
  closeStatus.textContent = "Demo data restored.";
  render();
});

refresh().catch((error) => {
  stats.innerHTML = `<article class="stat"><strong>Could not load demo data</strong><span>${error.message}</span></article>`;
});
