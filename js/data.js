/* data.js — the single storage layer for every module.
   Screens never touch localStorage directly; they call Data.list/get/create/update/remove.
   To move to a real server later, replace the bodies of these functions with fetch() calls. */

const DB_KEY = "pharmastack_db_v1";

const Data = (() => {
  const KEYS = [
    "categories", "generics", "manufacturers", "medicines", "suppliers", "racks",
    "purchaseOrders", "stockIn", "batches",
    "sales", "salesReturns", "purchaseReturns", "customers", "prescriptions",
    "credit", "expenses", "cashClosing",
    "users", "branches", "settings", "notifications", "audit", "contactMessages",
    "tenants", "plans", "subscriptions", "subscriptionPayments"
  ];

  let cache = null;

  function load() {
    if (cache) return cache;
    try {
      cache = JSON.parse(localStorage.getItem(DB_KEY));
    } catch (e) {
      console.warn("Could not read saved data, starting fresh.", e);
      cache = null;
    }
    if (!cache || !Array.isArray(cache.medicines)) {
      cache = seedDatabase(); // defined in sample-data.js
      persist();
    }
    return cache;
  }

  function persist() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(cache));
    } catch (e) {
      console.error("Could not save data.", e);
    }
  }

  function nextId(rows) {
    return rows.length ? Math.max(...rows.map((r) => Number(r.id) || 0)) + 1 : 1;
  }

  function table(key) {
    load();
    if (!Array.isArray(cache[key])) cache[key] = [];
    return cache[key];
  }

  function log(action, detail) {
    const audit = table("audit");
    audit.push({
      id: nextId(audit),
      date: new Date().toISOString().slice(0, 19).replace("T", " "),
      user: sessionStorage.getItem("ps_name") || "Owner (demo)",
      action,
      detail
    });
  }

  return {
    keys: KEYS,

    list(key) { return table(key).slice(); },
    get(key, id) {
      return table(key).find((r) => String(r.id) === String(id)) || null;
    },
    create(key, values) {
      const rows = table(key);
      const row = Object.assign({ id: nextId(rows) }, values, {
        createdAt: new Date().toISOString().slice(0, 19).replace("T", " ")
      });
      rows.push(row);
      log("create", key + " #" + row.id);
      persist();
      return row;
    },
    update(key, id, values) {
      const rows = table(key);
      const i = rows.findIndex((r) => String(r.id) === String(id));
      if (i < 0) return null;
      rows[i] = Object.assign({}, rows[i], values);
      log("update", key + " #" + id);
      persist();
      return rows[i];
    },
    remove(key, id) {
      const rows = table(key);
      const i = rows.findIndex((r) => String(r.id) === String(id));
      if (i < 0) return false;
      rows.splice(i, 1);
      log("delete", key + " #" + id);
      persist();
      return true;
    },
    // Reverse instead of delete for transactional modules.
    reverse(key, id, reason) {
      const row = this.get(key, id);
      if (!row) return null;
      row.status = "Reversed";
      row.reverseReason = reason;
      row.reversedAt = new Date().toISOString().slice(0, 19).replace("T", " ");
      log("reverse", key + " #" + id + " — " + reason);
      persist();
      return row;
    },
    log,
    exportAll() {
      load();
      return JSON.stringify(cache, null, 2);
    },
    importAll(json) {
      const parsed = JSON.parse(json); // throws on bad JSON, caught by caller
      if (!parsed || !Array.isArray(parsed.medicines)) throw new Error("Not a PharmaStack backup");
      cache = parsed;
      log("import", "full database");
      persist();
    },
    resetAll() {
      cache = seedDatabase();
      persist();
    }
  };
})();