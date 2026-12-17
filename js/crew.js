/* crew.js — CREW tab: add/edit/deactivate employees, search, category filter
   and pagination that stays fast with 300+ employees. */

let crewPage = 1;
const CREW_PAGE_SIZE = 50;

function initCrew() {
  document.getElementById("crewSearch").addEventListener("input", () => { crewPage = 1; renderCrew(); });
  document.getElementById("crewCategory").addEventListener("change", () => { crewPage = 1; renderCrew(); });
  document.getElementById("crewActive").addEventListener("change", () => { crewPage = 1; renderCrew(); });
  document.getElementById("crewPrev").addEventListener("click", () => { crewPage--; renderCrew(); });
  document.getElementById("crewNext").addEventListener("click", () => { crewPage++; renderCrew(); });
  document.getElementById("addEmpBtn").addEventListener("click", () => employeeForm(null));
}

function crewFiltered() {
  const q = document.getElementById("crewSearch").value.trim().toLowerCase();
  const cat = document.getElementById("crewCategory").value;
  const act = document.getElementById("crewActive").value;
  return EMPLOYEES_ALL.filter((e) =>
    (!cat || (e.category || "General") === cat) &&
    (act === "" || (act === "active" ? e.active : !e.active)) &&
    (!q || e.name.toLowerCase().includes(q) ||
      (e.job_title || "").toLowerCase().includes(q) || (e.phone || "").includes(q)));
}

// Full list (active + deactivated) kept separately for the Crew tab.
let EMPLOYEES_ALL = [];
async function loadAllEmployees() {
  EMPLOYEES_ALL = await SB.select("employees", {}, { col: "name" });
}

function renderCrew() {
  const rows = crewFiltered();
  const pages = Math.max(1, Math.ceil(rows.length / CREW_PAGE_SIZE));
  if (crewPage > pages) crewPage = pages;
  const slice = rows.slice((crewPage - 1) * CREW_PAGE_SIZE, crewPage * CREW_PAGE_SIZE);
  const tb = document.querySelector("#crewTable tbody");
  if (!rows.length) {
    tb.innerHTML = `<tr><td colspan="7"><div class="empty">No employees yet. Press “+ Add employee” to add your first crew member.</div></td></tr>`;
  } else {
    tb.innerHTML = slice.map((e) => `<tr class="${e.active ? "" : "row-muted"}">
      <td>${esc(e.name)}</td><td>${esc(e.category || "General")}</td>
      <td>${esc(e.job_title || "—")}</td><td>${esc(e.phone || "—")}</td>
      <td>${e.salary_type === "monthly" ? "Monthly " + money(e.monthly_salary) : "Daily " + money(e.daily_wage)}
          <span class="muted small">· OT ${money(e.overtime_rate)}/hr</span></td>
      <td>${e.joining_date || "—"}</td>
      <td><div class="row-actions">
        <button data-act="edit" data-id="${e.id}">Edit</button>
        <button data-act="toggle" data-id="${e.id}">${e.active ? "Deactivate" : "Reactivate"}</button>
      </div></td></tr>`).join("");
  }
  document.getElementById("crewCount").textContent =
    `${rows.length} employee${rows.length === 1 ? "" : "s"} · page ${crewPage} of ${pages}`;
  document.getElementById("crewPrev").disabled = crewPage <= 1;
  document.getElementById("crewNext").disabled = crewPage >= pages;

  tb.querySelectorAll("button").forEach((b) => b.addEventListener("click", async () => {
    const emp = EMPLOYEES_ALL.find((x) => String(x.id) === b.dataset.id);
    if (b.dataset.act === "edit") employeeForm(emp);
    else {
      if (!confirm(emp.active ? `Deactivate ${emp.name}? Their history is kept.` : `Reactivate ${emp.name}?`)) return;
      await SB.update("employees", emp.id, { active: !emp.active });
      await refreshCrew();
      toast(emp.active ? "Employee deactivated." : "Employee reactivated.");
    }
  }));
}

async function refreshCrew() {
  await loadAllEmployees();
  await reloadEmployees(); // refresh Today tab cache + category dropdowns
  renderCrew();
}

function employeeForm(emp) {
  const isEdit = !!emp;
  const back = openModal(`<h2>${isEdit ? "Edit" : "Add"} employee</h2>
    <form id="empForm" novalidate>
      <div class="field"><label for="fName">Full name *</label><input id="fName" value="${esc(emp?.name || "")}"></div>
      <div class="grid-2">
        <div class="field"><label for="fCat">Category *</label><input id="fCat" value="${esc(emp?.category || "General")}" placeholder="e.g. Mason, Helper, Driver"></div>
        <div class="field"><label for="fJob">Job title</label><input id="fJob" value="${esc(emp?.job_title || "")}"></div>
      </div>
      <div class="grid-2">
        <div class="field"><label for="fPhone">Phone</label><input id="fPhone" value="${esc(emp?.phone || "")}"></div>
        <div class="field"><label for="fJoin">Joining date</label><input id="fJoin" type="date" value="${emp?.joining_date || ""}"></div>
      </div>
      <div class="grid-2">
        <div class="field"><label for="fType">Salary type *</label>
          <select id="fType"><option value="monthly"${emp?.salary_type !== "daily" ? " selected" : ""}>Monthly salary</option>
          <option value="daily"${emp?.salary_type === "daily" ? " selected" : ""}>Daily wage</option></select></div>
        <div class="field"><label for="fOt">Overtime rate (per hour) *</label><input id="fOt" type="number" min="0" step="0.01" value="${emp?.overtime_rate ?? 0}"></div>
      </div>
      <div class="field" id="monthlyWrap"><label for="fMonthly">Monthly salary *</label><input id="fMonthly" type="number" min="0" value="${emp?.monthly_salary ?? 0}"></div>
      <div class="field" id="dailyWrap" hidden><label for="fDaily">Daily wage *</label><input id="fDaily" type="number" min="0" value="${emp?.daily_wage ?? 0}"></div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-close>Cancel</button>
        <button type="submit" class="btn btn-primary">${isEdit ? "Save changes" : "Add employee"}</button>
      </div>
    </form>`);

  back.querySelector("[data-close]").addEventListener("click", closeModal);
  const type = back.querySelector("#fType");
  type.addEventListener("change", () => {
    back.querySelector("#monthlyWrap").hidden = type.value === "daily";
    back.querySelector("#dailyWrap").hidden = type.value !== "daily";
  });

  back.querySelector("#empForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = back.querySelector("#fName").value.trim();
    const cat = back.querySelector("#fCat").value.trim();
    const ot = Number(back.querySelector("#fOt").value);
    if (!name || !cat) { toast("Name and category are required.", "err"); return; }
    if (ot < 0) { toast("Overtime rate cannot be negative.", "err"); return; }
    const values = {
      name, category: cat,
      job_title: back.querySelector("#fJob").value.trim() || null,
      phone: back.querySelector("#fPhone").value.trim() || null,
      joining_date: back.querySelector("#fJoin").value || null,
      salary_type: type.value,
      overtime_rate: ot,
      monthly_salary: type.value === "monthly" ? Number(back.querySelector("#fMonthly").value) || 0 : 0,
      daily_wage: type.value === "daily" ? Number(back.querySelector("#fDaily").value) || 0 : 0
    };
    if (values.salary_type === "monthly" && values.monthly_salary <= 0) { toast("Enter a monthly salary.", "err"); return; }
    if (values.salary_type === "daily" && values.daily_wage <= 0) { toast("Enter a daily wage.", "err"); return; }
    try {
      if (isEdit) await SB.update("employees", emp.id, values);
      else await SB.insert("employees", values);
      closeModal();
      await refreshCrew();
      toast(isEdit ? "Employee updated." : "Employee added.");
    } catch (err) { toast("Could not save: " + err.message, "err"); }
  });
}