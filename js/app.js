/* app.js — login flow, tab switching, shared helpers, and the TODAY tab
   (group photo, headcount, fast attendance marking with upsert). */

const MONTHS = ["January","February","March","April","May","June","July",
  "August","September","October","November","December"];

/* ---------- tiny UI helpers ---------- */
function toast(msg, kind = "ok") {
  const host = document.getElementById("toastHost");
  const el = document.createElement("div");
  el.className = "toast " + kind;
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function money(n) { return Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: 0 }); }
function todayISO() { return new Date().toISOString().slice(0, 10); }
function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); } // m = 1..12
function monthRange(y, m) { // m = 1..12
  const p = (n) => String(n).padStart(2, "0");
  return [`${y}-${p(m)}-01`, `${y}-${p(m)}-${p(daysInMonth(y, m))}`];
}
function downloadCSV(name, rows) {
  const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
function openModal(html) {
  const host = document.getElementById("modalHost");
  host.innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  const back = host.firstElementChild;
  back.addEventListener("click", (e) => { if (e.target === back) host.innerHTML = ""; });
  const f = back.querySelector("input,select,button");
  if (f) f.focus();
  return back;
}
function closeModal() { document.getElementById("modalHost").innerHTML = ""; }

/* ---------- boot / auth ---------- */
let EMPLOYEES = []; // cache of active employees for fast marking

document.addEventListener("DOMContentLoaded", async () => {
  SB.init();
  if (!SB.configured()) {
    const s = document.getElementById("loginStatus");
    s.className = "form-status err";
    s.textContent = "Supabase is not configured yet. Paste your project URL and anon key into js/config.js.";
    return;
  }
  SB.onAuthChange((session) => session ? showApp(session) : showLogin());
  const session = await SB.getSession();
  session ? showApp(session) : showLogin();

  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("loginStatus");
    const email = document.getElementById("loginEmail").value.trim();
    const pass = document.getElementById("loginPass").value;
    status.className = "form-status";
    if (!email.includes("@") || !pass) {
      status.className = "form-status err";
      status.textContent = "Enter your email and password.";
      return;
    }
    const btn = document.getElementById("loginBtn");
    btn.disabled = true; btn.textContent = "Signing in…";
    const err = await SB.signIn(email, pass);
    btn.disabled = false; btn.textContent = "Sign in";
    if (err) { status.className = "form-status err"; status.textContent = "Login failed: " + err.message; }
    else { status.className = "form-status ok"; status.textContent = "Signed in."; }
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await SB.signOut();
    showLogin();
  });

  // Tabs
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  initToday();
  initCrew();
  initRecords();
  initPayroll();
});

function showLogin() {
  document.getElementById("loginView").hidden = false;
  document.getElementById("appView").hidden = true;
}
async function showApp(session) {
  document.getElementById("loginView").hidden = true;
  document.getElementById("appView").hidden = false;
  document.getElementById("userEmail").textContent = session.user.email;
  await reloadEmployees();
  switchTab("today");
}

function switchTab(name) {
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".tabpane").forEach((p) => { p.hidden = p.id !== "tab-" + name; });
  if (name === "crew") renderCrew();
  if (name === "today") renderToday();
  if (name === "records") renderRecords();
}

async function reloadEmployees() {
  EMPLOYEES = await SB.select("employees", { active: true }, { col: "name" });
  fillCategorySelects();
}

function fillCategorySelects() {
  const cats = [...new Set(EMPLOYEES.map((e) => e.category || "General"))].sort();
  ["todayCategory", "crewCategory", "recCategory"].forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const cur = sel.value;
    sel.innerHTML = '<option value="">All categories</option>' +
      cats.map((c) => `<option${c === cur ? " selected" : ""}>${esc(c)}</option>`).join("");
  });
}

/* ================= TODAY TAB ================= */
const ATT_STATUS = [
  { key: "present", label: "Present", cls: "st-present" },
  { key: "absent", label: "Absent", cls: "st-absent" },
  { key: "leave", label: "Leave", cls: "st-leave" },
  { key: "half_day", label: "Half day", cls: "st-half" }
];

let dayState = {}; // employee_id -> {status, overtime_hours}

function initToday() {
  document.getElementById("todayDate").value = todayISO();
  document.getElementById("todayDate").addEventListener("change", loadDay);
  document.getElementById("todaySearch").addEventListener("input", renderToday);
  document.getElementById("todayCategory").addEventListener("change", renderToday);
  document.getElementById("markAllBtn").addEventListener("click", markAllPresent);
  document.getElementById("saveAttBtn").addEventListener("click", saveAttendance);
  document.getElementById("saveDayBtn").addEventListener("click", saveDayInfo);
  document.getElementById("dayPhoto").addEventListener("change", previewPhoto);
}

async function loadDay() {
  const date = document.getElementById("todayDate").value;
  if (!date) return;
  dayState = {};
  const recs = await SB.select("attendance_records", { date });
  recs.forEach((r) => { dayState[r.employee_id] = { status: r.status, overtime_hours: Number(r.overtime_hours || 0) }; });
  const [day] = await SB.select("attendance_days", { date });
  document.getElementById("dayHeadcount").value = day ? (day.headcount ?? 0) : 0;
  document.getElementById("dayNotes").value = day ? (day.notes || "") : "";
  document.getElementById("dayInfoStatus").textContent =
    day && day.photo_data ? "Group photo saved for this day." : "No group photo saved yet.";
  renderToday();
}

function filteredCrew() {
  const q = document.getElementById("todaySearch").value.trim().toLowerCase();
  const cat = document.getElementById("todayCategory").value;
  return EMPLOYEES.filter((e) =>
    (!cat || (e.category || "General") === cat) &&
    (!q || e.name.toLowerCase().includes(q) || (e.job_title || "").toLowerCase().includes(q)));
}

function renderToday() {
  const list = document.getElementById("todayList");
  const crew = filteredCrew();
  if (!crew.length) {
    list.innerHTML = `<div class="empty">No crew matches. Add employees in the Crew tab first.</div>`;
    return;
  }
  list.innerHTML = crew.map((e) => {
    const st = dayState[e.id] || {};
    const status = st.status || "";
    return `<div class="att-row" data-id="${e.id}">
      <div class="att-name"><strong>${esc(e.name)}</strong>
        <span class="muted small">${esc(e.category || "General")}${e.job_title ? " · " + esc(e.job_title) : ""}</span></div>
      <div class="att-btns">
        ${ATT_STATUS.map((s) => `<button class="pill ${s.cls} ${status === s.key ? "on" : ""}"
          data-status="${s.key}" aria-pressed="${status === s.key}">${s.label}</button>`).join("")}
      </div>
      <label class="ot">OT
        <input type="number" class="ot-input" min="0" step="0.5" value="${st.overtime_hours || 0}" aria-label="Overtime hours for ${esc(e.name)}">
      </label>
    </div>`;
  }).join("");

  list.querySelectorAll(".att-row").forEach((row) => {
    const id = row.dataset.id;
    row.querySelectorAll(".pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cur = dayState[id] || {};
        const next = cur.status === btn.dataset.status ? "" : btn.dataset.status;
        dayState[id] = { status: next, overtime_hours: Number(row.querySelector(".ot-input").value) || 0 };
        row.querySelectorAll(".pill").forEach((b) => {
          b.classList.toggle("on", b.dataset.status === next);
          b.setAttribute("aria-pressed", String(b.dataset.status === next));
        });
      });
    });
    row.querySelector(".ot-input").addEventListener("change", () => {
      dayState[id] = Object.assign({ status: "" }, dayState[id],
        { overtime_hours: Number(row.querySelector(".ot-input").value) || 0 });
    });
  });
}

function markAllPresent() {
  filteredCrew().forEach((e) => {
    dayState[e.id] = Object.assign({ status: "present", overtime_hours: 0 }, dayState[e.id], { status: "present" });
  });
  renderToday();
  toast("All filtered crew marked present. Press Save attendance to store it.");
}

async function saveAttendance() {
  const date = document.getElementById("todayDate").value;
  if (!date) { toast("Pick a date first.", "err"); return; }
  const rows = Object.entries(dayState)
    .filter(([, v]) => v.status)
    .map(([id, v]) => ({ employee_id: id, date, status: v.status, overtime_hours: v.overtime_hours || 0 }));
  if (!rows.length) { toast("Mark at least one person first.", "err"); return; }
  try {
    await SB.upsert("attendance_records", rows, "employee_id,date");
    toast(`Saved ${rows.length} attendance records for ${date}.`);
  } catch (e) { toast("Could not save: " + e.message, "err"); }
}

async function previewPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  // Downscale so the base64 photo stays small enough for a text column.
  const img = new Image();
  img.onload = () => {
    const max = 1000;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    document.getElementById("dayPhoto").dataset.dataUrl = canvas.toDataURL("image/jpeg", 0.7);
    document.getElementById("dayInfoStatus").textContent = "Photo ready — press Save day info.";
  };
  img.src = URL.createObjectURL(file);
}

async function saveDayInfo() {
  const date = document.getElementById("todayDate").value;
  if (!date) { toast("Pick a date first.", "err"); return; }
  const row = {
    date,
    headcount: Number(document.getElementById("dayHeadcount").value) || 0,
    notes: document.getElementById("dayNotes").value.trim() || null
  };
  const photo = document.getElementById("dayPhoto").dataset.dataUrl;
  if (photo) row.photo_data = photo;
  try {
    await SB.upsert("attendance_days", [row], "date");
    toast("Day info saved.");
    document.getElementById("dayInfoStatus").textContent =
      photo ? "Group photo saved for this day." : "Day info saved (photo unchanged).";
  } catch (e) { toast("Could not save day info: " + e.message, "err"); }
}