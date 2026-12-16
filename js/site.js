/* site.js — shared behaviour for the public pages and the demo forms. */

(function () {
  // Year stamps
  document.querySelectorAll("[data-year], #year").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // Mobile menu
  const toggle = document.getElementById("navToggle");
  if (toggle) {
    const nav = document.getElementById("mainNav");
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  // Hero counters (index.html) — computed from demo data, never invented
  const meds = document.getElementById("heroMeds");
  if (meds && window.Data) {
    const batches = Data.list("batches");
    const expiring = batches.filter((b) => {
      const d = Math.ceil((new Date(b.expiry) - new Date()) / 86400000);
      return d >= 0 && d <= 60;
    }).length;
    const udhaar = Data.list("credit").reduce((t, c) =>
      t + (c.type === "Given" ? Number(c.amount) : -Number(c.amount)), 0);
    const today = new Date().toISOString().slice(0, 10);
    const sales = Data.list("sales").filter((s) => s.date === today)
      .reduce((t, s) => t + Number(s.qty) * Number(s.unitPrice), 0);
    meds.textContent = Data.list("medicines").length;
    document.getElementById("heroExpiring").textContent = expiring;
    document.getElementById("heroUdhaar").textContent = "PKR " + udhaar.toLocaleString("en-PK");
    document.getElementById("heroSales").textContent = "PKR " + sales.toLocaleString("en-PK");
  }

  // Toast helper for pages that need it
  window.toast = function (msg, kind) {
    const el = document.createElement("div");
    el.className = "toast " + (kind || "");
    el.setAttribute("role", "status");
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  };

  // Contact form (demo only — saves to localStorage via Data)
  const contactForm = document.getElementById("contactForm");
  if (contactForm && window.Data) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = contactForm.name.value.trim();
      const email = contactForm.email.value.trim();
      const message = contactForm.message.value.trim();
      const status = document.getElementById("contactStatus");
      status.className = "form-status";
      if (!name || !message || !email.includes("@")) {
        status.classList.add("err");
        status.textContent = "Please fill in a name, a valid email and a message.";
        return;
      }
      Data.create("contactMessages", { name, email, message, date: new Date().toISOString().slice(0, 10) });
      status.classList.add("ok");
      status.textContent = "Saved to the Contact messages module in the app (demo only).";
      contactForm.reset();
    });
  }

  // Signup (demo only)
  const signupForm = document.getElementById("signupForm");
  if (signupForm) {
    signupForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = document.getElementById("signupStatus");
      const store = signupForm.store.value.trim();
      const name = signupForm.name.value.trim();
      const email = signupForm.email.value.trim();
      status.className = "form-status";
      if (!store || !name || !email.includes("@")) {
        status.classList.add("err");
        status.textContent = "Please fill in the store name, your name and a valid email.";
        return;
      }
      sessionStorage.setItem("ps_name", name);
      sessionStorage.setItem("ps_role", "owner");
      status.classList.add("ok");
      status.textContent = "Demo store ready — opening the app…";
      setTimeout(() => { location.href = "../app.html"; }, 900);
    });
  }

  // Login (demo role switcher)
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = loginForm.name.value.trim();
      const role = loginForm.querySelector("input[name=role]:checked").value;
      const status = document.getElementById("loginStatus");
      status.className = "form-status";
      if (!name) { status.classList.add("err"); status.textContent = "Please enter your name."; return; }
      sessionStorage.setItem("ps_name", name);
      sessionStorage.setItem("ps_role", role);
      status.classList.add("ok");
      status.textContent = "Opening the app as " + role + "…";
      setTimeout(() => { location.href = "../app.html"; }, 700);
    });
  }
})();