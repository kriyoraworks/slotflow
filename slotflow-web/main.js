const API_BASE = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" || window.location.protocol === "file:" ? "http://localhost:4000/api" : "https://slotflow-api-2y6r.onrender.com/api";

let authMode = "login";
let currentUser = JSON.parse(localStorage.getItem("slotflow_user") || "null");
let token = localStorage.getItem("slotflow_token") || null;

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
  updateAuthUI();
  checkHealth();
  loadSlots();
});

function showToast(message, isError = false) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.style.borderColor = isError ? "#ef4444" : "#d4af37";
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 3500);
}

async function apiFetch(endpoint, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

// Health Check
async function checkHealth() {
  const statusEl = document.getElementById("apiStatus");
  try {
    const data = await apiFetch("/health");
    statusEl.textContent = `API: ${data.status.toUpperCase()}`;
    statusEl.style.color = "#10b981";
  } catch {
    statusEl.textContent = "API: OFFLINE";
    statusEl.style.color = "#ef4444";
  }
}

// View Navigation
function switchView(view) {
  document.querySelectorAll(".view-section").forEach((el) => el.classList.add("hidden"));
  document.getElementById(`view-${view}`).classList.remove("hidden");

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });

  if (view === "home") loadSlots();
  if (view === "bookings") loadBookings();
  if (view === "admin") loadAdminData();
}

// Auth UI State
function updateAuthUI() {
  const navActions = document.getElementById("navActions");
  const navBookings = document.getElementById("navBookings");
  const navAdmin = document.getElementById("navAdmin");

  if (currentUser && token) {
    navBookings.classList.remove("hidden");
    navAdmin.classList.toggle("hidden", currentUser.role !== "admin");
    navActions.innerHTML = `
      <span class="user-pill">${currentUser.name} (${currentUser.role})</span>
      <button class="btn btn-ghost btn-sm" onclick="logout()">Logout</button>
    `;
  } else {
    navBookings.classList.add("hidden");
    navAdmin.classList.add("hidden");
    navActions.innerHTML = `
      <button class="btn btn-outline" onclick="openAuthModal('login')">Sign In</button>
      <button class="btn btn-gold" onclick="openAuthModal('register')">Join Now</button>
    `;
  }
}

function openAuthModal(mode) {
  switchAuthTab(mode);
  document.getElementById("authModal").classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

function switchAuthTab(mode) {
  authMode = mode;
  document.getElementById("tabLogin").classList.toggle("active", mode === "login");
  document.getElementById("tabRegister").classList.toggle("active", mode === "register");
  document.getElementById("nameField").classList.toggle("hidden", mode === "login");
  document.getElementById("roleField").classList.toggle("hidden", mode === "login");
  document.getElementById("authSubmitBtn").textContent =
    mode === "login" ? "Sign In" : "Create Account";
}

// Auth Form Submit
document.getElementById("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;
  const name = document.getElementById("authName").value.trim();
  const role = document.getElementById("authRole").value;

  try {
    const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
    const body = authMode === "login" ? { email, password } : { name, email, password, role };
    const data = await apiFetch(endpoint, { method: "POST", body: JSON.stringify(body) });

    token = data.token;
    currentUser = data.user;
    localStorage.setItem("slotflow_token", token);
    localStorage.setItem("slotflow_user", JSON.stringify(currentUser));

    updateAuthUI();
    closeModal("authModal");
    showToast(`Welcome, ${currentUser.name}!`);
  } catch (err) {
    showToast(err.message, true);
  }
});

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem("slotflow_token");
  localStorage.removeItem("slotflow_user");
  updateAuthUI();
  switchView("home");
  showToast("Signed out successfully");
}

// Load Public Slots
async function loadSlots() {
  const grid = document.getElementById("slotsGrid");
  const cacheEl = document.getElementById("cacheIndicator");

  try {
    const data = await apiFetch("/slots");
    cacheEl.textContent = `SOURCE: ${data.source.toUpperCase()}`;
    cacheEl.style.color = data.source === "redis" ? "#f3d06b" : "#9ca3af";

    if (!data.slots.length) {
      grid.innerHTML = `<div class="card"><p class="muted-text">No active slots available right now. Admin can publish slots from Admin Studio.</p></div>`;
      return;
    }

    grid.innerHTML = data.slots
      .map(
        (slot) => `
      <div class="card slot-card">
        <div class="slot-top">
          <span class="eyebrow">PRIVATE SESSION</span>
          <span class="capacity-badge">${slot.capacity} SEATS</span>
        </div>
        <h3>${slot.title}</h3>
        <p class="slot-host">Hosted by <strong>${slot.hostName}</strong></p>
        <div class="slot-time">📅 ${new Date(slot.startAt).toLocaleString()}</div>
        <button class="btn btn-gold full-width" onclick='openBookingModal(${JSON.stringify(slot)})'>
          Reserve Slot
        </button>
      </div>
    `
      )
      .join("");
  } catch (err) {
    grid.innerHTML = `<div class="card"><p class="muted-text">Unable to load slots: ${err.message}</p></div>`;
  }
}

// Booking Modal
function openBookingModal(slot) {
  if (!token) {
    openAuthModal("login");
    showToast("Please sign in to reserve a slot");
    return;
  }
  document.getElementById("modalSlotId").value = slot._id;
  document.getElementById("modalSlotTitle").textContent = slot.title;
  document.getElementById("modalSlotMeta").textContent =
    `Host: ${slot.hostName} • ${new Date(slot.startAt).toLocaleString()}`;
  document.getElementById("bookingNotes").value = "";
  document.getElementById("bookingModal").classList.remove("hidden");
}

document.getElementById("bookingForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const slotId = document.getElementById("modalSlotId").value;
  const notes = document.getElementById("bookingNotes").value.trim();

  try {
    await apiFetch("/bookings", {
      method: "POST",
      body: JSON.stringify({ slotId, notes }),
    });
    closeModal("bookingModal");
    showToast("Reservation submitted (Status: Pending)");
  } catch (err) {
    showToast(err.message, true);
  }
});

// My Bookings
async function loadBookings() {
  const container = document.getElementById("bookingsList");
  try {
    const data = await apiFetch("/bookings");
    if (!data.bookings.length) {
      container.innerHTML = `<div class="card"><p class="muted-text">You have no reservations yet.</p></div>`;
      return;
    }

    container.innerHTML = data.bookings
      .map(
        (b) => `
      <div class="card booking-row">
        <div>
          <h3>${b.slot ? b.slot.title : "Slot Removed"}</h3>
          <p class="muted-text" style="margin:0;">
            Host: ${b.slot ? b.slot.hostName : "N/A"} • 
            ${b.slot ? new Date(b.slot.startAt).toLocaleString() : ""}
          </p>
          ${b.notes ? `<p style="font-size:0.85rem; margin-top:0.4rem; color:#d4af37;">Note: ${b.notes}</p>` : ""}
        </div>
        <span class="status-badge status-${b.status}">${b.status}</span>
      </div>
    `
      )
      .join("");
  } catch (err) {
    showToast(err.message, true);
  }
}

// Admin Studio
document.getElementById("createSlotForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("slotTitle").value.trim();
  const hostName = document.getElementById("slotHost").value.trim();
  const startAt = document.getElementById("slotDate").value;
  const capacity = Number(document.getElementById("slotCapacity").value);

  try {
    await apiFetch("/slots", {
      method: "POST",
      body: JSON.stringify({ title, hostName, startAt, capacity }),
    });
    e.target.reset();
    showToast("New slot published & Redis cache cleared!");
    loadAdminData();
  } catch (err) {
    showToast(err.message, true);
  }
});

async function loadAdminData() {
  try {
    const [slotsData, bookingsData] = await Promise.all([
      apiFetch("/slots"),
      apiFetch("/bookings"),
    ]);

    const adminSlots = document.getElementById("adminSlotsList");
    adminSlots.innerHTML = slotsData.slots.length
      ? slotsData.slots
          .map(
            (s) => `
        <div class="mini-item">
          <div>
            <strong>${s.title}</strong>
            <div style="font-size:0.8rem; color:#9ca3af;">${s.hostName} • ${new Date(s.startAt).toLocaleString()}</div>
          </div>
          <button class="btn btn-reject btn-sm" onclick="deactivateSlot('${s._id}')">Deactivate</button>
        </div>
      `
          )
          .join("")
      : `<p class="muted-text" style="margin:0;">No active slots.</p>`;

    const adminBookings = document.getElementById("adminBookingsList");
    adminBookings.innerHTML = bookingsData.bookings.length
      ? bookingsData.bookings
          .map(
            (b) => `
        <div class="mini-item">
          <div>
            <strong>${b.slot ? b.slot.title : "Slot"}</strong>
            <div style="font-size:0.8rem; color:#9ca3af;">
              Client: ${b.user ? b.user.name : "User"} (${b.user ? b.user.email : ""}) • 
              <span class="gold-text">${b.status.toUpperCase()}</span>
            </div>
          </div>
          <div style="display:flex; gap:0.4rem;">
            <button class="btn btn-approve btn-sm" onclick="updateBookingStatus('${b._id}', 'approved')">Approve</button>
            <button class="btn btn-reject btn-sm" onclick="updateBookingStatus('${b._id}', 'rejected')">Reject</button>
          </div>
        </div>
      `
          )
          .join("")
      : `<p class="muted-text" style="margin:0;">No bookings yet.</p>`;
  } catch (err) {
    showToast(err.message, true);
  }
}

async function deactivateSlot(id) {
  try {
    await apiFetch(`/slots/${id}`, { method: "DELETE" });
    showToast("Slot deactivated & cache cleared");
    loadAdminData();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function updateBookingStatus(id, status) {
  try {
    await apiFetch(`/bookings/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    showToast(`Booking marked as ${status}`);
    loadAdminData();
  } catch (err) {
    showToast(err.message, true);
  }
}
