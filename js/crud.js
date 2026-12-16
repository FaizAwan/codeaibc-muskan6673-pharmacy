/* crud.js — the generic CRUD engine. Renders every module screen from its
   config in modules.js: list, search, filter, sort, pagination, detail view,
   create/edit form with validation, delete confirm (or reverse with reason),
   empty states and toast messages. */

const Crud = (() => {
  const PAGE_SIZE = 8;
  const state = {}; // per-module view state: search, filter, sort, page

  function st(key) {
    if (!state[key]) state[key] = { search: "", filter: "", sortKey: "", sortDir: 1, page: 1 };
    return state[key];
  }

  function refOptions(field) {
    return Data.list(field.ref).map((r) => r.name || r.title || r.code || String(r.id));
  }

  function fieldOptions(field) {
    if (field.type === "ref") return refOptions(field);
    if (field.type === "select") return field.options || [];
    return [];
  }

  function displayValue(mod, field, row) {
    let v = row[field.name];
    if (v === undefined || v === null || v === "") return "—";
    if (field.type === "number") return Number(v).toLocaleString("en-PK");
    return String(v);
  }

  /* ---------- filtering / sorting / paging ---------- */
  function visibleRows(mod) {
    const s = st(mod.key);
    let rows = Data.list(mod.key);
    if (s.search) {
      const q = s.search.toLowerCase();
      rows = rows.filter((r) => mod.fields.some((f) => String(r[f.name] || "").toLowerCase().includes(q)));
    }
    const filterField = mod.fields.find((f) => f.filter);
    if (s.filter && filterField) {
      rows = rows.filter((r) => String(r[filterField.name]) === s.filter);
    }
    if (s.sortKey) {
      const f = mod.fields.find((x) => x.name === s.sortKey);
      rows = rows.slice().sort((a, b) => {
        const av = a[s.sortKey], bv = b[s.sortKey];
        let c;
        if (f && f.type === "number") c = Number(av) - Number(bv);
        else c = String(av).localeCompare(String(bv));
        return c * s.sortDir;
      });
    }
    return rows;
  }

  /* ---------- stock helpers ---------- */
  function adjustStock(medicineName, batchNo, qty, sign) {
    const batch = Data.list("batches").find(
      (b) => b.medicine === medicineName && b.batchNo === batchNo
    );
    if (!batch) return;
    Data.update("batches", batch.id, { qty: Math.max(0, Number(batch.qty) + sign * Number(qty)) });
  }

  /* ---------- rendering ---------- */
  function render(mod, root) {
    const s = st(mod.key);
    const rows = visibleRows(mod);
    const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    if (s.page > pages) s.page = pages;
    const pageRows = rows.slice((s.page - 1) * PAGE_SIZE, s.page * PAGE_SIZE);
    const listFields = mod.fields.filter((f) => f.list).slice(0, 6);
    const filterField = mod.fields.find((f) => f.filter);

    const toolbar = `
      <div class="toolbar">
        <input type="search" placeholder="Search ${mod.title.toLowerCase()}…" value="${escapeHtml(s.search)}"
          aria-label="Search ${mod.title}" data-crud="search">
        ${filterField ? `<select aria-label="Filter by ${filterField.label}" data-crud="filter">
          <option value="">All ${escapeHtml(filterField.label.toLowerCase())}</option>
          ${fieldOptions(filterField).map((o) =>
            `<option ${s.filter === o ? "selected" : ""}>${escapeHtml(o)}</option>`).join("")}
        </select>` : ""}
        <span style="color:var(--muted);font-size:0.9rem">${rows.length} record${rows.length === 1 ? "" : "s"}</span>
        <span style="flex:1"></span>
        <button class="btn btn-ghost" data-crud="print">Print</button>
        ${mod.readonly ? "" : `<button class="btn btn-primary" data-crud="new">Add ${mod.title.toLowerCase().replace(/s$/, "")}</button>`}
      </div>`;

    let body;
    if (rows.length === 0) {
      body = `<div class="table-empty">
        <h3>Nothing here yet</h3>
        <p>${s.search || s.filter ? "No records match your search or filter." : "Records you add will appear here."}</p>
      </div>`;
    } else {
      body = `<div class="table-wrap"><table class="data">
        <thead><tr>${listFields.map((f) => `<th><button data-crud="sort" data-key="${f.name}"
          aria-label="Sort by ${f.label}">${escapeHtml(f.label)}${s.sortKey === f.name ? (s.sortDir === 1 ? " ↑" : " ↓") : ""}</button></th>`).join("")}
          <th><span class="visually-hidden">Actions</span></th></tr></thead>
        <tbody>${pageRows.map((row) => `<tr>
          ${listFields.map((f) => `<td>${escapeHtml(displayValue(mod, f, row))}${cellFlag(mod, f, row)}</td>`).join("")}
          <td><div class="row-actions">
            <button data-crud="view" data-id="${row.id}">View</button>
            ${mod.readonly ? "" : `<button data-crud="edit" data-id="${row.id}">Edit</button>`}
            ${mod.readonly ? "" : mod.noDelete
              ? `<button data-crud="reverse" data-id="${row.id}">Reverse</button>`
              : `<button data-crud="delete" data-id="${row.id}">Delete</button>`}
          </div></td>
        </tr>`).join("")}</tbody>
      </table></div>
      <div class="pager">
        <span>Page ${s.page} of ${pages}</span>
        <button data-crud="prev" ${s.page <= 1 ? "disabled" : ""}>Previous</button>
        <button data-crud="next" ${s.page >= pages ? "disabled" : ""}>Next</button>
      </div>`;
    }

    root.innerHTML = `<div class="panel">${toolbar}${body}</div>`;
    wire(mod, root);
  }

  function cellFlag(mod, field, row) {
    if (mod.expiryFlag && field.name === "expiry" && row.expiry) {
      const days = daysUntil(row.expiry);
      if (days < 0) return ` <span class="tag err">Expired</span>`;
      if (days <= 60) return ` <span class="tag warn">${days}d left</span>`;
    }
    if (field.name === "status" && row.status === "Reversed") return "";
    return "";
  }

  function daysUntil(dateStr) {
    return Math.ceil((new Date(dateStr) - new Date()) / 86400000);
  }

  function wire(mod, root) {
    root.querySelectorAll("[data-crud]").forEach((el) => {
      const act = el.dataset.crud;
      if (act === "search") {
        el.addEventListener("input", () => { st(mod.key).search = el.value; st(mod.key).page = 1; render(mod, root); });
      } else if (act === "filter") {
        el.addEventListener("change", () => { st(mod.key).filter = el.value; st(mod.key).page = 1; render(mod, root); });
      } else if (act === "sort") {
        el.addEventListener("click", () => {
          const s = st(mod.key);
          if (s.sortKey === el.dataset.key) s.sortDir *= -1; else { s.sortKey = el.dataset.key; s.sortDir = 1; }
          render(mod, root);
        });
      } else if (act === "prev" || act === "next") {
        el.addEventListener("click", () => { st(mod.key).page += act === "next" ? 1 : -1; render(mod, root); });
      } else if (act === "print") {
        el.addEventListener("click", () => window.print());
      } else if (act === "new") {
        el.addEventListener("click", () => openForm(mod, root, null));
      } else {
        el.addEventListener("click", () => {
          const row = Data.get(mod.key, el.dataset.id);
          if (!row) return;
          if (act === "view") openDetail(mod, row);
          else if (act === "edit") openForm(mod, root, row);
          else if (act === "delete") confirmDelete(mod, row, root);
          else if (act === "reverse") confirmReverse(mod, row, root);
        });
      }
    });
  }

  /* ---------- modals ---------- */
  function modal(html) {
    const back = document.createElement("div");
    back.className = "modal-backdrop";
    back.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
    back.addEventListener("click", (e) => { if (e.target === back) back.remove(); });
    document.body.appendChild(back);
    const first = back.querySelector("input, select, textarea, button");
    if (first) first.focus();
    return back;
  }

  function openDetail(mod, row) {
    const items = mod.fields.map((f) =>
      `<dt>${escapeHtml(f.label)}</dt><dd>${escapeHtml(displayValue(mod, f, row))}</dd>`).join("");
    modal(`<h2>${escapeHtml(mod.title)} — record #${row.id}</h2>
      <dl class="detail-list">${items}</dl>
      <div class="modal-actions"><button class="btn" data-close>Close</button></div>`)
      .querySelector("[data-close]").addEventListener("click", (e) => e.target.closest(".modal-backdrop").remove());
  }

  function openForm(mod, root, row) {
    const isEdit = !!row;
    const inputs = mod.fields.filter((f) => !(isEdit && f.name === "status" && mod.noDelete)).map((f) => {
      const val = row ? (row[f.name] ?? "") : (f.type === "select" && f.options?.length ? f.options[0] : "");
      const opts = fieldOptions(f);
      let control;
      if (opts.length) {
        control = `<select name="${f.name}" ${f.required ? "required" : ""}>
          <option value="">Choose…</option>
          ${opts.map((o) => `<option ${String(val) === String(o) ? "selected" : ""}>${escapeHtml(o)}</option>`).join("")}
        </select>`;
      } else if (f.type === "textarea") {
        control = `<textarea name="${f.name}" rows="3">${escapeHtml(val)}</textarea>`;
      } else {
        control = `<input name="${f.name}" type="${f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}"
          value="${escapeHtml(val)}" ${f.required ? "required" : ""} ${f.min !== undefined ? `min="${f.min}"` : ""}>`;
      }
      return `<div class="field"><label>${escapeHtml(f.label)}${f.required ? " *" : ""}</label>${control}
        <p class="field-error" hidden></p></div>`;
    }).join("");

    const back = modal(`<h2>${isEdit ? "Edit" : "Add"} ${escapeHtml(mod.title.toLowerCase().replace(/s$/, ""))}</h2>
      <form novalidate>${inputs}
      <div class="modal-actions">
        <button type="button" class="btn" data-close>Cancel</button>
        <button type="submit" class="btn btn-primary">${isEdit ? "Save changes" : "Create"}</button>
      </div></form>`);
    back.querySelector("[data-close]").addEventListener("click", () => back.remove());

    back.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      let ok = true;
      const values = {};
      mod.fields.forEach((f) => {
        const el = form.elements[f.name];
        if (!el) return;
        const err = el.closest(".field").querySelector(".field-error");
        el.setAttribute("aria-invalid", "false");
        err.hidden = true;
        const v = el.value.trim();
        if (f.required && !v) { ok = false; el.setAttribute("aria-invalid", "true"); err.textContent = f.label + " is required."; err.hidden = false; }
        else if (f.type === "number" && v && Number(v) < (f.min ?? 0)) { ok = false; el.setAttribute("aria-invalid", "true"); err.textContent = "Enter " + f.min + " or more."; err.hidden = false; }
        values[f.name] = f.type === "number" ? (v === "" ? "" : Number(v)) : v;
      });
      if (!ok) return;

      // stock rules for sales
      if (mod.key === "sales" && !isEdit) {
        const batch = Data.list("batches").find((b) => b.medicine === values.medicine && b.batchNo === values.batchNo);
        if (!batch) { toast("No batch " + values.batchNo + " found for this medicine. Add it in Batches first.", "err"); return; }
        if (Number(batch.qty) < Number(values.qty)) { toast("Only " + batch.qty + " left in batch " + values.batchNo + ".", "err"); return; }
      }
      if (mod.key === "purchaseReturns" && !isEdit) {
        const batch = Data.list("batches").find((b) => b.medicine === values.medicine);
        if (!batch || Number(batch.qty) < Number(values.qty)) { toast("Not enough stock in batches to return.", "err"); return; }
      }

      if (isEdit) {
        Data.update(mod.key, row.id, values);
        toast(mod.title + " updated.", "ok");
      } else {
        if (mod.noDelete) values.status = "Active";
        Data.create(mod.key, values);
        // stock effects: sale takes out, returns put back
        if (mod.stockEffect === "out") adjustStock(values.medicine, values.batchNo || firstBatch(values.medicine), values.qty, -1);
        if (mod.stockEffect === "in") adjustStock(values.medicine, firstBatch(values.medicine), values.qty, 1);
        if (mod.key === "stockIn") ensureBatch(values);
        toast(mod.title + " added.", "ok");
      }
      back.remove();
      render(mod, root);
    });
  }

  function firstBatch(medicineName) {
    const b = Data.list("batches").find((x) => x.medicine === medicineName);
    return b ? b.batchNo : "";
  }

  // Stock in also creates/updates the batch record so expiry tracking stays real.
  function ensureBatch(values) {
    const existing = Data.list("batches").find((b) => b.medicine === values.medicine && b.batchNo === values.batchNo);
    if (existing) {
      Data.update("batches", existing.id, { qty: Number(existing.qty) + Number(values.qty), expiry: values.expiry });
    } else {
      const racks = Data.list("racks");
      Data.create("batches", { medicine: values.medicine, batchNo: values.batchNo, expiry: values.expiry, qty: Number(values.qty), rack: racks[0] ? racks[0].code : "" });
    }
  }

  function confirmDelete(mod, row, root) {
    const back = modal(`<h2>Delete this record?</h2>
      <p>This removes ${escapeHtml(mod.title.toLowerCase().replace(/s$/, ""))} #${row.id} permanently.</p>
      <div class="modal-actions">
        <button class="btn" data-close>Keep it</button>
        <button class="btn btn-danger" data-go>Delete</button>
      </div>`);
    back.querySelector("[data-close]").addEventListener("click", () => back.remove());
    back.querySelector("[data-go]").addEventListener("click", () => {
      Data.remove(mod.key, row.id);
      back.remove();
      toast("Record deleted.", "ok");
      render(mod, root);
    });
  }

  function confirmReverse(mod, row, root) {
    const back = modal(`<h2>Reverse this record?</h2>
      <p>${escapeHtml(mod.title)} records are never erased. Reversing keeps the record and marks it cancelled.</p>
      <div class="field"><label for="revReason">Reason *</label>
      <input id="revReason" placeholder="e.g. entered by mistake">
      <p class="field-error" hidden>A reason is required.</p></div>
      <div class="modal-actions">
        <button class="btn" data-close>Cancel</button>
        <button class="btn btn-danger" data-go>Reverse record</button>
      </div>`);
    back.querySelector("[data-close]").addEventListener("click", () => back.remove());
    const reason = back.querySelector("#revReason");
    const err = back.querySelector(".field-error");
    back.querySelector("[data-go]").addEventListener("click", () => {
      if (!reason.value.trim()) { err.hidden = false; reason.focus(); return; }
      Data.reverse(mod.key, row.id, reason.value.trim());
      // put stock back / take it out when reversing
      if (mod.stockEffect === "out") adjustStock(row.medicine, row.batchNo || firstBatch(row.medicine), row.qty, 1);
      if (mod.stockEffect === "in") adjustStock(row.medicine, firstBatch(row.medicine), row.qty, -1);
      back.remove();
      toast("Record reversed with reason.", "ok");
      render(mod, root);
    });
  }

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  return { render, escapeHtml, daysUntil };
})();