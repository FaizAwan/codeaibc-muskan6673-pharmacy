/* records.js — RECORDS tab: monthly per-employee summary and day-by-day
   verification, plus CSV export. */

let REC_CACHE = []; // attendance rows for the selected month

function initRecords() {
  const mSel = document.getElementById("recMonth");
  mSel.innerHTML = MONTHS.map((m, i) => `<option value="${i + 1}"${i + 1 === new Date().getMonth() + 1 ? " selected" : ""}>${m}</option>`).join("");
  document.getElementById("recYear").value = new Date().getFullYear();
  ["recMonth", "recYear", "recCategory"].forEach((id) =>
    document.getElementById(id).addEventListener("change", renderRecords));
  document.getElementById("recCsvBtn").addEventListener("click", exportRecordsCSV);
  document.getElementById("recDetailClose").addEventListener("click", () => {
    document.getElementById("recDetailCard").hidden = true;
  });
}

async function renderRecords() {
  const y = Number(document.getElementById("recYear").value);
  const m = Number(document.getElementById("recMonth").value);
  const cat = document.getElementById("recCategory").value;
  const box = document.getElementById("recSummary");
  if (!y || !m) { box.innerHTML = `<div class="empty">Pick a month and year.</div>`; return; }
  box.innerHTML = `<div class="loading">Loading records…</div>`;
  try {
    await loadAllEmployees();
    const [from, to] = monthRange(y, m);
    REC_CACHE = await SB.selectInRange("attendance_records", "date", from, to);
    const crew = EMPLOYEES_ALL.filter((e) => !cat || (e.category || "General") === cat);
    const byEmp = {};
    REC_CACHE.forEach((r) => {
      (byEmp[r.employee_id] = byEmp[r.employee_id] || []).push(r);
    });
    const rows = crew.map((e) => {
      const recs = byEmp[e.id] || [];
      const count = (s) => recs.filter((r) => r.status === s).length;
      return {
        emp: e,
        present: count("present"),
        half: count("half_day"),
        absent: count("absent"),
        leave: count("leave"),
        ot: recs.reduce((t, r) => t + Number(r.overtime_hours || 0), 0),
        recs
      };
    });
    if (!rows.length) {
      box.innerHTML = `<div class="empty">No attendance records for ${MONTHS[m - 1]} ${y}${cat ? " in " + esc(cat) : ""}.</div>`;
      return;
    }
    box.innerHTML = `<div class="table-wrap"><table class="data">
      <thead><tr><th>Employee</th><th>Category</th><th>Present</th><th>Half days</th><th>Absent</th><th>Leave</th><th>OT hours</th><th></th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td>${esc(r.emp.name)}</td><td>${esc(r.emp.category || "General")}</td>
        <td>${r.present}</td><td>${r.half}</td><td>${r.absent}</td><td>${r.leave}</td><td>${r.ot}</td>
        <td><button class="btn btn-ghost btn-sm" data-id="${r.emp.id}">View days</button></td>
      </tr>`).join("")}</tbody></table></div>`;
    box.querySelectorAll("button[data-id]").forEach((b) =>
      b.addEventListener("click", () => showEmployeeDays(rows.find((r) => String(r.emp.id) === b.dataset.id))));
  } catch (e) {
    box.innerHTML = `<div class="empty">Could not load records: ${esc(e.message)}</div>`;
  }
}

function showEmployeeDays(row) {
  if (!row) return;
  const y = Number(document.getElementById("recYear").value);
  const m = Number(document.getElementById("recMonth").value);
  const days = daysInMonth(y, m);
  const map = {};
  row.recs.forEach((r) => { map[r.date] = r; });
  let html = `<div class="day-grid">`;
  for (let d = 1; d <= days; d++) {
    const date = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const r = map[date];
    const cls = r ? { present: "st-present", absent: "st-absent", leave: "st-leave", half_day: "st-half" }[r.status] : "";
    html += `<div class="day-cell ${cls}" title="${r ? r.status + (r.overtime_hours ? " · OT " + r.overtime_hours + "h" : "") : "no record"}">
      <span>${d}</span><small>${r ? r.status === "half_day" ? "½" : r.status[0].toUpperCase() : "·"}</small></div>`;
  }
  html += `</div>`;
  document.getElementById("recDetailTitle").textContent = `${row.emp.name} — ${MONTHS[m - 1]} ${y}`;
  document.getElementById("recDetail").innerHTML = html;
  document.getElementById("recDetailCard").hidden = false;
  document.getElementById("recDetailCard").scrollIntoView({ behavior: "smooth" });
}

function exportRecordsCSV() {
  const y = Number(document.getElementById("recYear").value);
  const m = Number(document.getElementById("recMonth").value);
  const cat = document.getElementById("recCategory").value;
  const crew = EMPLOYEES_ALL.filter((e) => !cat || (e.category || "General") === cat);
  const byEmp = {};
  REC_CACHE.forEach((r) => { (byEmp[r.employee_id] = byEmp[r.employee_id] || []).push(r); });
  const out = [["Employee", "Category", "Present", "Half days", "Absent", "Leave", "Overtime hours"]];
  crew.forEach((e) => {
    const recs = byEmp[e.id] || [];
    const c = (s) => recs.filter((r) => r.status === s).length;
    out.push([e.name, e.category || "General", c("present"), c("half_day"), c("absent"), c("leave"),
      recs.reduce((t, r) => t + Number(r.overtime_hours || 0), 0)]);
  });
  downloadCSV(`crewclock-records-${y}-${String(m).padStart(2, "0")}.csv`, out);
  toast("Records CSV downloaded.");
}