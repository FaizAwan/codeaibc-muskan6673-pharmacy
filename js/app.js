/* app.js — dashboard shell: sidebar, routing, KPIs, banner, barcode labels,
   settings (with export/import JSON) and the demo role switcher. */

(function () {
  const role = sessionStorage.getItem("ps_role") || "owner";
  const userName = sessionStorage.getItem("ps_name") || "Ahmed Raza";

  /* ---------- sidebar ---------- */
  const GROUP_TITLES = {
    "Overview": ["dashboard"],
    "Catalogue": ["medicines", "categories", "generics", "manufacturers", "suppliers", "racks"],
    "Inventory": ["purchaseOrders", "stockIn", "batches"],
    "Sales and customers": ["sales", "salesReturns", "purchaseReturns", "customers", "prescriptions"],
    "Money": ["credit", "expenses", "cashClosing"],
    "Organisation": ["users", "branches", "settings", "notifications", "audit", "contactMessages"],
    "SaaS": ["tenants", "plans", "subscriptions", "subscriptionPayments"]
  };

  function allowed(key) {
    const mod = moduleByKey(key);
    if (mod && mod.superOnly) return role === "superadmin";
    if (mod && mod.ownerOnly) return role === "owner" || role === "superadmin";
    if (role === "salesman") return !["users", "branches", "settings", "audit"].includes(key);
    return true;
  }

  function buildSidebar() {
    const nav = document.getElementById("sideNav");
    const links = [["dashboard", "Dashboard"]];
    Object.entries(GROUP_TITLES).forEach(([group, keys]) => {
      const visible = keys.filter(allowed);
      if (!visible.length) return;
      const items = visible.map((k) => {
        const mod = moduleByKey(k);
        return `<a class="side-link" href="#/m/${k}" data-key="${k}">${mod ? mod.title : (k === "dashboard" ? "Dashboard" : k)}</a>`;
      }).join("");
      links.push(group, items);
    });
    // Build grouped html
    let html = `<a class="side-link" href="#/dashboard" data-key="dashboard">Dashboard</a>`;
    Object.entries(GROUP_TITLES).forEach(([group, keys]) => {
      const visible = keys.filter((k) => k !== "dashboard" && allowed(k) && k !== "settings");
      if (!visible.length) return;
      html += `<div class="side-group"><h3>${group}</h3>` +
        visible.map((k) => `<a class="side-link" href="#/m/${k}" data-key="${k}">${moduleByKey(k).title}</a>`).join("") + `</div>`;
    });
    if (allowed("settings")) {
      html += `<div class="side-group"><h3>Tools</h3>
        <a class="side-link" href="#/barcode" data-key="barcode">Barcode labels</a>
        <a class="side-link" href="#/settings" data-key="settings">Settings &amp; backup</a></div>`;
    }
    nav.innerHTML = html;
  }

  function markActive(key) {
    document.querySelectorAll(".side-link").forEach((a) => {
      a.classList.toggle("active", a.dataset.key === key);
    });
  }

  /* ---------- dashboard ---------- */
  const fmt = (n) => "PKR " + Number(n || 0).toLocaleString("en-PK");

  function renderDashboard(root) {
    const meds = Data.list("medicines");
    const batches = Data.list("batches");
    const sales = Data.list("sales").filter((s) => s.status !== "Reversed");
    const returns = Data.list("salesReturns").filter((s) => s.status !== "Reversed");
    const credit = Data.list("credit").filter((c) => c.status !== "Reversed");
    const expenses = Data.list("expenses").filter((e) => e.status !== "Reversed");
    const today = new Date().toISOString().slice(0, 10);

    const stockUnits = batches.reduce((t, b) => t + Number(b.qty || 0), 0);
    const stockValue = batches.reduce((t, b) => {
      const med = meds.find((m) => m.name === b.medicine);
      return t + Number(b.qty || 0) * Number(med ? med.purchasePrice : 0);
    }, 0);
    const todaySales = sales.filter((s) => s.date === today)
      .reduce((t, s) => t + Number(s.qty) * Number(s.unitPrice), 0);
    const expired = batches.filter((b) => Crud.daysUntil(b.expiry) < 0);
    const expiringSoon = batches.filter((b) => { const d = Crud.daysUntil(b.expiry); return d >= 0 && d <= 60; });
    const udhaar = credit.reduce((t, c) => t + (c.type === "Given" ? Number(c.amount) : -Number(c.amount)), 0)
      + Data.list("customers").reduce((t, c) => t + Number(c.openingBalance || 0), 0);
    const todayExpenses = expenses.filter((e) => e.date === today).reduce((t, e) => t + Number(e.amount), 0);

    root.innerHTML = `
      <div class="dynamic-banner" role="region" aria-label="Upgrade notice">
        <div>
          <h2>Do you want to make this DYNAMIC?</h2>
          <p>All data here lives only in this browser. The next step is Python and PostgreSQL with real logins and a live server.</p>
        </div>
        <a class="btn btn-accent btn-lg" href="pages/dynamic.html">See the upgrade steps</a>
      </div>
      <div class="kpi-grid">
        <div class="kpi"><span>Medicines in catalogue</span><strong>${meds.length}</strong></div>
        <div class="kpi"><span>Units in stock</span><strong>${stockUnits.toLocaleString("en-PK")}</strong></div>
        <div class="kpi"><span>Stock value at cost</span><strong>${fmt(stockValue)}</strong></div>
        <div class="kpi"><span>Sales today</span><strong>${fmt(todaySales)}</strong></div>
        <div class="kpi warn"><span>Expired batches</span><strong>${expired.length}</strong></div>
        <div class="kpi"><span>Expiring within 60 days</span><strong>${expiringSoon.length}</strong></div>
        <div class="kpi"><span>Udhaar outstanding</span><strong>${fmt(udhaar)}</strong></div>
        <div class="kpi"><span>Expenses today</span><strong>${fmt(todayExpenses)}</strong></div>
      </div>
      <div class="panel">
        <div class="toolbar"><strong>Expiring and expired batches</strong>
          <span style="flex:1"></span>
          <a class="btn btn-ghost" href="#/m/batches">Open batches</a></div>
        ${expired.concat(expiringSoon).length ? `<div class="table-wrap"><table class="data">
          <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Quantity</th><th>State</th></tr></thead>
          <tbody>${expired.concat(expiringSoon).map((b) => {
            const d = Crud.daysUntil(b.expiry);
            return `<tr><td>${Crud.escapeHtml(b.medicine)}</td><td>${Crud.escapeHtml(b.batchNo)}</td>
              <td>${b.expiry}</td><td>${b.qty}</td>
              <td>${d < 0 ? '<span class="tag err">Expired</span>' : '<span class="tag warn">' + d + ' days left</span>'}</td></tr>`;
          }).join("")}</tbody></table></div>`
        : `<div class="table-empty"><h3>Nothing expiring soon</h3><p>Batches close to expiry will appear here.</p></div>`}
      </div>
      <p style="color:var(--muted);font-size:0.9rem;margin-top:1rem">All figures are computed from the demo data in this browser. Sales returns today: ${returns.length}.</p>`;
  }

  /* ---------- barcode labels ---------- */
  function renderBarcode(root) {
    const meds = Data.list("medicines");
    const select = `<select id="labelPick" aria-label="Add a medicine to labels">
      <option value="">Choose a medicine…</option>
      ${meds.map((m) => `<option value="${m.id}">${Crud.escapeHtml(m.name)}</option>`).join("")}</select>`;
    root.innerHTML = `<div class="panel">
      <div class="label-pick">${select}<button class="btn btn-primary" id="labelAdd">Add label</button>
        <button class="btn btn-ghost" id="labelPrint">Print sheet</button></div>
      <div class="label-grid" id="labelGrid"></div></div>`;
    const grid = root.querySelector("#labelGrid");
    const chosen = [];
    function draw() {
      grid.innerHTML = chosen.map((m) => `<div class="label-card">
        <strong>${Crud.escapeHtml(m.name)}</strong>
        <div class="bars" aria-hidden="true">${"<i></i>".repeat(18)}</div>
        <code>${String(m.id).padStart(6, "0")}${m.salePrice} PKR</code></div>`).join("") ||
        `<div class="table-empty"><h3>No labels chosen</h3><p>Pick medicines above to build a printable label sheet.</p></div>`;
    }
    root.querySelector("#labelAdd").addEventListener("click", () => {
      const id = root.querySelector("#labelPick").value;
      const med = meds.find((m) => String(m.id) === id);
      if (med && !chosen.find((c) => c.id === med.id)) { chosen.push(med); draw(); }
    });
    root.querySelector("#labelPrint").addEventListener("click", () => window.print());
    draw();
  }

  /* ---------- settings + backup ---------- */
  function renderSettings(root) {
    const s = Data.get("settings", 1) || { storeName: "", address: "", currency: "PKR", taxPercent: 0 };
    root.innerHTML = `
      <div class="panel" style="padding:1.4rem;display:grid;gap:1rem;max-width:560px">
        <h2 style="margin:0">Store settings</h2>
        <form id="settingsForm" class="form" novalidate>
          <div class="field"><label for="setName">Store name</label><input id="setName" value="${Crud.escapeHtml(s.storeName)}" required></div>
          <div class="field"><label for="setAddr">Address</label><input id="setAddr" value="${Crud.escapeHtml(s.address || "")}"></div>
          <div class="grid-2">
            <div class="field"><label for="setCur">Currency</label><input id="setCur" value="${Crud.escapeHtml(s.currency)}"></div>
            <div class="field"><label for="setTax">Tax percent</label><input id="setTax" type="number" min="0" value="${s.taxPercent ?? 0}"></div>
          </div>
          <button class="btn btn-primary" type="submit">Save settings</button>
        </form>
      </div>
      <div class="panel" style="padding:1.4rem;display:grid;gap:1rem;max-width:560px;margin-top:1rem">
        <h2 style="margin:0">Backup (JSON)</h2>
        <p style="margin:0;color:var(--muted)">Export saves every module to a file; import restores it.</p>
        <div style="display:flex;gap:0.7rem;flex-wrap:wrap">
          <button class="btn btn-primary" id="expBtn">Export all data</button>
          <label class="btn btn-ghost" style="cursor:pointer">Import backup<input id="impFile" type="file" accept="application/json" style="display:none"></label>
          <button class="btn btn-danger" id="resetBtn">Reset demo data</button>
        </div>
      </div>`;

    root.querySelector("#settingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = root.querySelector("#setName").value.trim();
      if (!name) { toast("Store name is required.", "err"); return; }
      if (Data.list("settings").length) Data.update("settings", 1, {
        storeName: name, address: root.querySelector("#setAddr").value.trim(),
        currency: root.querySelector("#setCur").value.trim() || "PKR",
        taxPercent: Number(root.querySelector("#setTax").value) || 0
      });
      else Data.create("settings", { storeName: name, address: root.querySelector("#setAddr").value.trim(), currency: "PKR", taxPercent: 0 });
      toast("Settings saved.", "ok");
    });

    root.querySelector("#expBtn").addEventListener("click", () => {
      const blob = new Blob([Data.exportAll()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "pharmastack-backup.json";
      a.click();
      URL.revokeObjectURL(a.href);
      toast("Backup downloaded.", "ok");
    });

    root.querySelector("#impFile").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          Data.importAll(reader.result);
          toast("Backup imported.", "ok");
          route();
        } catch (err) { toast("That file is not a valid backup.", "err"); }
      };
      reader.readAsText(file);
    });

    root.querySelector("#resetBtn").addEventListener("click", () => {
      if (!confirm("Replace all data with fresh demo data?")) return;
      Data.resetAll();
      toast("Demo data restored.", "ok");
      route();
    });
  }

  /* ---------- router ---------- */
  function route() {
    const root = document.getElementById("view");
    const hash = location.hash || "#/dashboard";
    const parts = hash.replace(/^#\//, "").split("/");
    const key = parts[0] === "m" ? parts[1] : parts[0];
    document.getElementById("pageTitle").textContent =
      key === "dashboard" ? "Dashboard" : key === "barcode" ? "Barcode labels" :
      key === "settings" ? "Settings and backup" : (moduleByKey(key) ? moduleByKey(key).title : "Dashboard");
    markActive(key);

    if (key === "dashboard") renderDashboard(root);
    else if (key === "barcode") renderBarcode(root);
    else if (key === "settings") renderSettings(root);
    else {
      const mod = moduleByKey(key);
      if (!mod || !allowed(key)) { root.innerHTML = `<div class="panel table-empty"><h3>Not available</h3><p>This screen is not part of the current demo role. Switch role from the header.</p></div>`; return; }
      Crud.render(mod, root);
    }
  }

  /* ---------- boot ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    buildSidebar();
    document.getElementById("roleChip").textContent = userName + " — " + role;
    document.getElementById("sideToggle").addEventListener("click", () => {
      document.querySelector(".sidebar").classList.toggle("open");
    });
    document.getElementById("view").addEventListener("click", () => {
      document.querySelector(".sidebar").classList.remove("open");
    });
    document.getElementById("roleSwitch").addEventListener("change", (e) => {
      sessionStorage.setItem("ps_role", e.target.value);
      buildSidebar();
      route();
      toast("Role switched to " + e.target.value + " (demo).", "ok");
    });
    window.addEventListener("hashchange", route);
    route();
  });
})();