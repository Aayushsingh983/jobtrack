// JobTrack — Application Tracker (HTML/CSS/JS)
// Data stored in localStorage

const STORAGE_KEY = "jobtrack_apps_v1";

const jobForm = document.querySelector("#jobForm");
const editIdEl = document.querySelector("#editId");

const companyEl = document.querySelector("#company");
const roleEl = document.querySelector("#role");
const dateEl = document.querySelector("#date");
const statusEl = document.querySelector("#status");
const noteEl = document.querySelector("#note");

const tbody = document.querySelector("#tbody");
const emptyState = document.querySelector("#emptyState");
const formTitle = document.querySelector("#formTitle");
const submitBtn = document.querySelector("#submitBtn");
const resetBtn = document.querySelector("#resetBtn");
const countPill = document.querySelector("#countPill");

const searchEl = document.querySelector("#search");
const filterEl = document.querySelector("#filter");
const sortEl = document.querySelector("#sort");

const clearBtn = document.querySelector("#clearBtn");
const exportBtn = document.querySelector("#exportBtn");
const importInput = document.querySelector("#importInput");

const toast = document.querySelector("#toast");

let apps = loadApps();

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  window.clearTimeout(showToast._t);
  showToast._t = window.setTimeout(() => toast.classList.remove("show"), 1800);
}

function saveApps() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
}

function loadApps() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function statusBadge(status) {
  const cls = status.toLowerCase();
  return `
    <span class="badge ${cls}">
      <span class="dot" aria-hidden="true"></span>
      ${status}
    </span>
  `;
}

function setFormMode(mode, app = null) {
  if (mode === "add") {
    formTitle.textContent = "Add Application";
    submitBtn.textContent = "Add";
    editIdEl.value = "";
    jobForm.reset();
    dateEl.value = todayISO();
    statusEl.value = "Applied";
    companyEl.focus();
  } else {
    formTitle.textContent = "Edit Application";
    submitBtn.textContent = "Save";
    editIdEl.value = app.id;
    companyEl.value = app.company;
    roleEl.value = app.role;
    dateEl.value = app.date;
    statusEl.value = app.status;
    noteEl.value = app.note || "";
    companyEl.focus();
  }
}

function getViewApps() {
  const q = (searchEl.value || "").trim().toLowerCase();
  const filter = filterEl.value;
  const sort = sortEl.value;

  let list = [...apps];

  if (filter !== "All") {
    list = list.filter((a) => a.status === filter);
  }

  if (q) {
    list = list.filter((a) => {
      const hay = `${a.company} ${a.role} ${a.status}`.toLowerCase();
      return hay.includes(q);
    });
  }

  if (sort === "newest") {
    list.sort((a, b) => b.date.localeCompare(a.date));
  } else if (sort === "oldest") {
    list.sort((a, b) => a.date.localeCompare(b.date));
  } else if (sort === "companyAZ") {
    list.sort((a, b) => a.company.localeCompare(b.company));
  } else if (sort === "companyZA") {
    list.sort((a, b) => b.company.localeCompare(a.company));
  }

  return list;
}

function render() {
  const view = getViewApps();
  countPill.textContent = `${apps.length} total`;

  emptyState.style.display = apps.length === 0 ? "block" : "none";
  tbody.innerHTML = "";

  if (view.length === 0) {
    // If apps exist but filters/search hide them, show table with no rows
    return;
  }

  const rows = view
    .map((a) => {
      const safeCompany = escapeHTML(a.company);
      const safeRole = escapeHTML(a.role);
      const safeNote = escapeHTML(a.note || "");

      return `
        <tr>
          <td>
            <div class="cell-main">${safeCompany}</div>
            ${safeNote ? `<div class="cell-sub">${safeNote}</div>` : ""}
          </td>
          <td>${safeRole}</td>
          <td>${formatDate(a.date)}</td>
          <td>${statusBadge(a.status)}</td>
          <td>
            <div class="row-actions">
              <button class="btn icon-btn" data-action="edit" data-id="${a.id}">Edit</button>
              <button class="btn btn-danger icon-btn" data-action="delete" data-id="${a.id}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  tbody.innerHTML = rows;
}

function formatDate(iso) {
  // Keeps it simple and consistent
  // Example: 2026-01-21 -> 21 Jan 2026
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${d} ${months[m - 1]} ${y}`;
}

function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// --- Events ---

jobForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const company = companyEl.value.trim();
  const role = roleEl.value.trim();
  const date = dateEl.value;
  const status = statusEl.value;
  const note = noteEl.value.trim();

  if (!company || !role || !date || !status) {
    showToast("Please fill all required fields.");
    return;
  }

  const existingId = editIdEl.value;

  if (existingId) {
    const idx = apps.findIndex((a) => a.id === existingId);
    if (idx !== -1) {
      apps[idx] = { ...apps[idx], company, role, date, status, note };
      saveApps();
      render();
      showToast("Updated!");
      setFormMode("add");
    }
  } else {
    apps.unshift({
      id: uid(),
      company,
      role,
      date,
      status,
      note
    });
    saveApps();
    render();
    showToast("Added!");
    setFormMode("add");
  }
});

resetBtn.addEventListener("click", () => {
  setFormMode("add");
  showToast("Form reset.");
});

tbody.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;
  const app = apps.find((a) => a.id === id);
  if (!app) return;

  if (action === "edit") {
    setFormMode("edit", app);
    showToast("Editing mode.");
  }

  if (action === "delete") {
    const ok = confirm(`Delete "${app.company} — ${app.role}"?`);
    if (!ok) return;

    apps = apps.filter((a) => a.id !== id);
    saveApps();
    render();
    showToast("Deleted.");
    if (editIdEl.value === id) setFormMode("add");
  }
});

[searchEl, filterEl, sortEl].forEach((el) => {
  el.addEventListener("input", render);
  el.addEventListener("change", render);
});

clearBtn.addEventListener("click", () => {
  if (apps.length === 0) {
    showToast("Nothing to clear.");
    return;
  }
  const ok = confirm("Clear all applications? This cannot be undone.");
  if (!ok) return;
  apps = [];
  saveApps();
  render();
  setFormMode("add");
  showToast("Cleared.");
});

exportBtn.addEventListener("click", () => {
  const data = JSON.stringify(apps, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "jobtrack-export.json";
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
  showToast("Exported JSON.");
});

importInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);

    if (!Array.isArray(parsed)) throw new Error("Invalid format");
    // basic validation
    const cleaned = parsed
      .filter((x) => x && typeof x === "object")
      .map((x) => ({
        id: String(x.id || uid()),
        company: String(x.company || "").trim(),
        role: String(x.role || "").trim(),
        date: String(x.date || todayISO()),
        status: ["Applied","Interview","Rejected","Selected"].includes(x.status) ? x.status : "Applied",
        note: String(x.note || "").trim()
      }))
      .filter((x) => x.company && x.role && x.date);

    apps = cleaned;
    saveApps();
    render();
    setFormMode("add");
    showToast("Imported!");
  } catch {
    showToast("Import failed. Please choose a valid JSON export file.");
  } finally {
    importInput.value = "";
  }
});

// Init
dateEl.value = todayISO();
render();
setFormMode("add");
