const express = require("express");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 3018;
const ROOT = __dirname;
const SEED_PATH = path.join(ROOT, "data", "seed.json");
const RUNTIME_PATH = path.join(ROOT, "data", "runtime.json");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeRuntime(state) {
  fs.writeFileSync(RUNTIME_PATH, JSON.stringify(state, null, 2));
}

function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function hydrate(seed) {
  return {
    ...seed,
    followups: seed.followups.map((item) => ({
      ...item,
      dueDate: item.dueDate || addDays(seed.asOf, item.dueOffsetDays || 0),
    })),
  };
}

function loadState() {
  if (!fs.existsSync(RUNTIME_PATH)) {
    writeRuntime(hydrate(readJson(SEED_PATH)));
  }
  return readJson(RUNTIME_PATH);
}

function daysBetween(asOf, dueDate) {
  const start = new Date(`${asOf}T00:00:00Z`);
  const end = new Date(`${dueDate}T00:00:00Z`);
  return Math.round((end - start) / 86400000);
}

function patientMap(state) {
  return Object.fromEntries(state.patients.map((patient) => [patient.id, patient]));
}

function priorityFor(followup, patient, asOf) {
  if (followup.status !== "open") {
    return { score: 0, band: "closed", reason: "Visit already closed." };
  }
  const daysUntil = daysBetween(asOf, followup.dueDate);
  let score = 10;
  const reasons = [];

  if (daysUntil < 0) {
    score += 40 + Math.min(20, Math.abs(daysUntil) * 4);
    reasons.push(`${Math.abs(daysUntil)} day(s) overdue`);
  } else if (daysUntil === 0) {
    score += 28;
    reasons.push("due today");
  } else if (daysUntil <= 3) {
    score += 14;
    reasons.push(`due in ${daysUntil} day(s)`);
  } else {
    reasons.push(`due in ${daysUntil} day(s)`);
  }

  if (patient.risk === "high") {
    score += 22;
    reasons.push("high-risk condition");
  } else if (patient.risk === "medium") {
    score += 10;
    reasons.push("medium-risk condition");
  }

  if (followup.missedLastVisit) {
    score += 18;
    reasons.push("missed the last visit");
  }

  let band = "routine";
  if (score >= 70) band = "urgent";
  else if (score >= 45) band = "today";
  else if (score >= 28) band = "soon";

  return {
    score,
    band,
    daysUntil,
    reason: reasons.join("; "),
  };
}

function decorate(state) {
  const patients = patientMap(state);
  const followups = state.followups.map((followup) => {
    const patient = patients[followup.patientId];
    return {
      ...followup,
      patient,
      priority: priorityFor(followup, patient, state.asOf),
    };
  });
  const open = followups.filter((item) => item.status === "open");
  const queue = [...open].sort((a, b) => b.priority.score - a.priority.score);
  return {
    ...state,
    followups,
    queue,
    counts: {
      open: open.length,
      overdue: open.filter((item) => item.priority.daysUntil < 0).length,
      dueToday: open.filter((item) => item.priority.daysUntil === 0).length,
      completed: followups.filter((item) => item.status === "completed").length,
    },
    assistantNote:
      "Priority is a local rule score from overdue days, visit risk, and missed visits. It is not a diagnosis and does not call an external model.",
  };
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(ROOT, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "clinic-follow-up-tracker", practice: true, port: PORT });
});

app.get("/api/state", (_req, res) => {
  res.json(decorate(loadState()));
});

app.post("/api/followups/:id/complete", (req, res) => {
  const state = loadState();
  const followup = state.followups.find((item) => item.id === req.params.id);
  if (!followup) {
    res.status(404).json({ error: "Follow-up not found" });
    return;
  }
  followup.status = "completed";
  followup.note = String(req.body.note || followup.note || "").trim();
  writeRuntime(state);
  res.json(decorate(state));
});

app.post("/api/followups", (req, res) => {
  const state = loadState();
  const patientId = String(req.body.patientId || "");
  const reason = String(req.body.reason || "").trim();
  const dueDate = String(req.body.dueDate || "").trim();
  if (!state.patients.some((patient) => patient.id === patientId)) {
    res.status(400).json({ error: "Choose a seeded patient" });
    return;
  }
  if (!reason || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    res.status(400).json({ error: "Reason and due date are required" });
    return;
  }
  state.followups.unshift({
    id: `f-${Date.now()}`,
    patientId,
    reason,
    dueDate,
    dueOffsetDays: daysBetween(state.asOf, dueDate),
    status: "open",
    missedLastVisit: Boolean(req.body.missedLastVisit),
    note: "",
  });
  writeRuntime(state);
  res.status(201).json(decorate(state));
});

app.post("/api/reset", (_req, res) => {
  const hydrated = hydrate(readJson(SEED_PATH));
  writeRuntime(hydrated);
  res.json(decorate(hydrated));
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Clinic Follow-up Tracker (PRACTICE BUILD) running at http://127.0.0.1:${PORT}`);
});
