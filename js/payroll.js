/* payroll.js — PAYROLL tab: generate a salary sheet from attendance,
   edit deductions, save draft, verify, then mark paid (with confirmation). */

let payLines = [];   // computed lines for the current screen
let payRun = null;   // the payroll_runs row for the selected month/year

function initPayroll() {
  const mSel = document.getElementById("payMonth");
  mSel.innerHTML = MONTHS.map((m, i) => `<option value="${i + 1}"${i + 1 === new Date().getMonth() + 1 ? " selected" : ""}>${m}</option>`).join("");
  document.getElementById("payYear").value = new Date().getFullYear();
  document.getElementById("genPayBtn").addEventListener("click", generatePayroll);
  document.getElementById("savePayBtn").addEventListener("click", savePayroll);
  document.getElementById("verifyBtn").addEventListener("click", verifyRun);
  document.getElementById("payBtn").addEventListener("click", markPaid);
  document.getElementById("payCsvBtn").addEventListener("click", exportPayrollCSV);
  document.getElementById("payPrintBtn").addEventListener("click", () => window.print());
}

function computeLine(emp, recs, daysInMonthCount) {
  const c = (s) => recs.filter((r) => r.status === s).length;
  const present = c("present"), half = c("half_day"), absent = c("absent"), leave = c("leave");
  const ot = recs.reduce((t, r) => t + Number(r.overtime_hours || 0), 0);
  const worked = present + half * 0.5;
  const base = emp.salary_type === "monthly"
    ? (Number(emp.monthly_salary) / daysInMonthCount) * worked
    : Number(emp.daily_wage) * worked;
  const otAmount = ot * Number(emp.overtime_rate || 0);
  return {
    employee_id: emp.id, name: emp.name, category: emp.category || "General",
    present_days: present, half_days: half, absent_days: absent, leave_days: leave,
    overtime_hours: ot, base_amount: Math.round(base), overtime_amount: Math.round(otAmount),
    deductions: 0, net_amount: Math.round(base) + Math.round(otAmount)
  };
}

async function generatePayroll() {
  const y = Number(document.getElementById("payYear").value);
  const m = Number(document.getElementById("payMonth").value);
  if (!y || !m) { toast("Pick a month and year.", "err"); return; }
  const card = document.getElementById("payCard");
  card.hidden = true;
  try {
    await loadAllEmployees();
    const [from, to] = monthRange(y, m);
    const recs = await SB.selectInRange("attendance_records", "date", from, to);
    if (!recs.length) { toast("No attendance records for this month — nothing to generate.", "err"); return; }
    const byEmp = {};
    recs.forEach((r) => { (byEmp[r.employee_id] = byEmp[r.employee_id] || []).push(r); });
    const dim = daysInMonth(y, m);
    payLines = EMPLOYEES_ALL
      .filter((e) => byEmp[e.id])
      .map((e) => computeLine(e, byEmp[e.id], dim));

    // Load an existing run for this month/year, if any.
    const runs = await SB.select("payroll_runs", { month: m, year: y });
    payRun = runs[0] || null;
    if (payRun) {
      const saved = await SB.select("payroll_lines", { payroll_run_id: payRun.id });
      saved.forEach((s) => {
        const line = payLines.find((l) => l.employee_id === s.employee_id);
        if (line) { line.deductions = Number(s.deductions || 0); line.net_amount = line.base_amount + line.overtime_amount - line.deductions; }
      });
    }
    renderPayroll();
    card.hidden = false;
    toast(payRun ? "Loaded existing payroll run." : "Payroll generated from attendance.");
  } catch (e) { toast("Could not generate payroll: " + e.message, "err"); }
}

function renderPayroll() {
  const tb = document.querySelector("#payTable tbody");
  tb.innerHTML = payLines.map((l, i) => `<tr>
    <td>${esc(l.name)}<span class="muted small"> · ${esc(l.category)}</span></td>
    <td>${l.present_days}</td><td>${l.half_days}</td><td>${l.absent_days}</td><td>${l.leave_days}</td>
    <td>${l.overtime_hours}</td><td>${money(l.base_amount)}</td><td>${money(l.overtime_amount)}</td>
    <td><input type="number" class="ded-input" data-i="${i}" min="0" value="${l.deductions}" aria-label="Deductions for ${esc(l.name)}"></td>
    <td><strong>${money(l.net_amount)}</strong></td></tr>`).join("");
  renderTotals();
  tb.querySelectorAll(".ded-input").forEach((inp) => inp.addEventListener("input", () => {
    const l = payLines[Number(inp.dataset.i)];
    l.deductions = Math.max(0, Number(inp.value) || 0);
    l.net_amount = l.base_amount + l.overtime_amount - l.deductions;
    inp.closest("tr").children[9].innerHTML = `<strong>${money(l.net_amount)}</strong>`;
    renderTotals();
  }));
  const badge = document.getElementById("runStatus");
  const status = payRun ? payRun.status : "not saved";
  badge.textContent = "Run status: " + status;
  badge.className = "run-status rs-" + (payRun ? payRun.status : "none");
  const locked = payRun && payRun.status !== "draft";
  ["savePayBtn", "verifyBtn"].forEach((id) => document.getElementById(id).disabled = locked);
  document.getElementById("payBtn").disabled = !payRun || payRun.status !== "verified";
}

function renderTotals() {
  const t = (f) => payLines.reduce((s, l) => s + Number(l[f] || 0), 0);
  document.getElementById("payTotals").innerHTML =
    `<td><strong>Totals (${payLines.length} employees)</strong></td><td></td><td></td><td></td><td></td>
     <td>${t("overtime_hours")}</td><td>${money(t("base_amount"))}</td><td>${money(t("overtime_amount"))}</td>
     <td>${money(t("deductions"))}</td><td><strong>${money(t("net_amount"))}</strong></td>`;
}

async function savePayroll() {
  const y = Number(document.getElementById("payYear").value);
  const m = Number(document.getElementById("payMonth").value);
  try {
    if (!payRun) {
      payRun = await SB.insert("payroll_runs", { month: m, year: y, status: "draft" });
    } else {
      await SB.update("payroll_runs", payRun.id, { status: "draft" });
      payRun.status = "draft";
    }
    await SB.upsert("payroll_lines", payLines.map((l) => ({
      payroll_run_id: payRun.id, employee_id: l.employee_id,
      present_days: l.present_days, half_days: l.half_days, absent_days: l.absent_days,
      leave_days: l.leave_days, overtime_hours: l.overtime_hours,
      base_amount: l.base_amount, overtime_amount: l.overtime_amount,
      deductions: l.deductions, net_amount: l.net_amount
    })), "payroll_run_id,employee_id");
    toast("Payroll draft saved.");
    renderPayroll();
  } catch (e) { toast("Could not save payroll: " + e.message, "err"); }
}

async function verifyRun() {
  if (!payRun) { toast("Save the draft first.", "err"); return; }
  if (!confirm("Verify this payroll run? Verified runs are locked before payment.")) return;
  await SB.update("payroll_runs", payRun.id, { status: "verified" });
  payRun.status = "verified";
  toast("Run verified. You can now mark it paid.");
  renderPayroll();
}

async function markPaid() {
  if (!payRun || payRun.status !== "verified") return;
  const total = payLines.reduce((s, l) => s + l.net_amount, 0);
  if (!confirm(`Mark this run as PAID for ${money(total)} PKR total? This cannot be undone from the app.`)) return;
  await SB.update("payroll_runs", payRun.id, { status: "paid" });
  payRun.status = "paid";
  toast("Payroll marked as paid.");
  renderPayroll();
}

function exportPayrollCSV() {
  if (!payLines.length) { toast("Generate a payroll first.", "err"); return; }
  const y = document.getElementById("payYear").value, m = document.getElementById("payMonth").value;
  const out = [["Employee", "Category", "Present", "Half", "Absent", "Leave", "OT hours",
                "Base", "Overtime", "Deductions", "Net"]];
  payLines.forEach((l) => out.push([l.name, l.category, l.present_days, l.half_days, l.absent_days,
    l.leave_days, l.overtime_hours, l.base_amount, l.overtime_amount, l.deductions, l.net_amount]));
  out.push([], ["Run status", payRun ? payRun.status : "not saved"]);
  downloadCSV(`crewclock-payroll-${y}-${String(m).padStart(2, "0")}.csv`, out);
  toast("Payroll CSV downloaded.");
}