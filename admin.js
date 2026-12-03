/**
 * GARRA ON LINE — Painel Administrativo em tela inteira.
 * Reaproveita os módulos DOM existentes sem reescrever app.js/ops-workspace.js.
 */
(() => {
  "use strict";

  const adminScreen = document.getElementById("garra-admin-screen");
  const adminWhats = document.getElementById("garra-admin-whatsapp");
  const openBtn = document.getElementById("btn-open-admin");
  const closeBtn = document.getElementById("admin-close");
  const backBtn = document.getElementById("admin-back-home");
  const navBtns = Array.from(document.querySelectorAll(".admin-nav-btn[data-admin]"));
  const panels = Array.from(document.querySelectorAll(".admin-panel"));
  const titleEl = document.getElementById("admin-section-title");
  const subEl = document.getElementById("admin-section-sub");
  const profileName = document.getElementById("admin-profile-name");
  const profileRole = document.getElementById("admin-profile-role");
  const userFilter = document.getElementById("admin-user-filter");
  const addUserBtn = document.getElementById("admin-add-user");
  const userList = document.getElementById("admin-usuarios-list");
  const usersControls = document.getElementById("admin-usuarios-controls");

  const LABELS = {
    visao: ["Dashboard / KPIs", "Indicadores consolidados da Operação Sapucaí"],
    pontos: ["Pontos CFTV", "Cadastro, filtros e checklist de 300 câmeras"],
    os: ["Ordens de Serviço", "OS de campo com fila offline-first"],
    frota: ["Frota & Técnicos", "Eventos de campo, veículos e deslocamento"],
    comercial: ["Comercial", "Vendas e prospecção"],
    financeiro: ["Financeiro", "Entradas, conciliação e valores"],
    telemetria: ["Sincronia & Telemetria", "Fila, cliente_sync_id e status de envio"],
    usuarios: ["Conta & Permissões", "Sessão, perfil e controle de acesso"]
  };

  const USERS_KEY = "garra_admin_users_v1";
  const movedNodes = new Map();
  let activeAdmin = "visao";

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function moveNode(selector, targetId) {
    const node = document.querySelector(selector);
    const target = document.getElementById(targetId);
    if (!node || !target || node.parentElement === target) return;
    if (!movedNodes.has(node)) {
      movedNodes.set(node, {
        parent: node.parentElement,
        next: node.nextSibling,
        className: node.className
      });
    }
    if (node.id === "view-pontos") node.classList.remove("hidden");
    target.appendChild(node);
  }

  function restoreMovedNodes() {
    for (const [node, origin] of movedNodes.entries()) {
      origin.parent?.insertBefore(node, origin.next);
      if (node.classList.contains("view")) node.classList.add("hidden");
      node.className = origin.className;
    }
    movedNodes.clear();
  }

  function moveOpsWorkspace(tab) {
    const controls = document.getElementById("garra-ops-controls");
    if (!controls) return;
    const targetId = {
      os: "admin-os-mount",
      frota: "admin-frota-mount",
      comercial: "admin-comercial-mount",
      financeiro: "admin-financeiro-mount",
      fila: "admin-telemetria-mount"
    }[tab];
    const target = document.getElementById(targetId);
    if (!target) return;
    if (controls.parentElement !== target) {
      if (!movedNodes.has(controls)) {
        movedNodes.set(controls, { parent: controls.parentElement, next: controls.nextSibling });
      }
      target.appendChild(controls);
    }
    const tabBtn = controls.querySelector(`[data-tab="${tab}"]`);
    if (tabBtn) tabBtn.click();
  }

  function cloneMount(selector, targetId) {
    const source = document.querySelector(selector);
    const target = document.getElementById(targetId);
    if (!source || !target) return;
    target.innerHTML = source.innerHTML;
  }

  function syncDashboardMounts() {
    cloneMount("#kpiGrid", "admin-kpi-mount");
    cloneMount("#statusBars", "admin-status-mount");
    cloneMount("#categoryBars", "admin-category-mount");
    cloneMount("#alertsList", "admin-alerts-mount");
  }

  function syncDataMounts() {
    moveNode("#view-pontos", "admin-pontos-mount");
  }

  function syncWorkspaceMounts(tab) {
    moveOpsWorkspace(tab);
  }

  function defaultUsers() {
    return [
      { name: "BRafaelS", email: "brunorafael.nocode@gmail.com", role: "Administrador" },
      { name: "Operador NOC", email: "operador@garraonline.com.br", role: "Operador" },
      { name: "Técnico de Campo", email: "tecnico@garraonline.com.br", role: "Campo" }
    ];
  }

  function loadUsers() {
    try {
      const parsed = JSON.parse(localStorage.getItem(USERS_KEY) || "");
      return Array.isArray(parsed) && parsed.length ? parsed : defaultUsers();
    } catch (_) {
      return defaultUsers();
    }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function renderUsers(filter = "") {
    if (!userList) return;
    const users = loadUsers();
    const term = filter.trim().toLowerCase();
    const rows = users.filter((u) => !term || [u.name, u.email, u.role].join(" ").toLowerCase().includes(term));
    userList.innerHTML = rows.length ? `
      <div style="overflow-x:auto;">
        <table class="admin-table">
          <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Ação</th></tr></thead>
          <tbody>${rows.map((u) => `
            <tr data-user-email="${esc(u.email)}">
              <td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td>
              <td><button type="button" class="garra-btn" data-remove-user="${esc(u.email)}">Remover</button></td>
            </tr>`).join("")}</tbody>
        </table>
      </div>` : '<div class="admin-empty">Nenhum usuário encontrado pelo filtro.</div>';
  }

  function renderUserControls() {
    if (!usersControls) return;
    const email = window.GARRA_AUTH_SESSION?.user?.email || "";
    usersControls.innerHTML = `
      <div class="garra-auth-status">Sessão Supabase: ${esc(email || "não autenticada / chaves não configuradas")}</div>`;
  }

  function syncUsers() {
    renderUserControls();
    renderUsers(userFilter?.value || "");
  }

  function syncProfile() {
    const user = window.GARRA_AUTH_SESSION?.user;
    if (profileName) profileName.textContent = user?.email || "Operador GARRA";
    if (profileRole) profileRole.textContent = user?.email
      ? "Sessão autenticada via Supabase"
      : "Sessão: verificar Conta / Login";
  }

  function setActiveAdmin(key) {
    if (!LABELS[key]) return;
    activeAdmin = key;
    navBtns.forEach((btn) => btn.classList.toggle("admin-active", btn.dataset.admin === key));
    panels.forEach((panel) => panel.classList.toggle("admin-active", panel.id === `admin-${key}`));
    if (titleEl) titleEl.textContent = LABELS[key][0];
    if (subEl) subEl.textContent = LABELS[key][1];
    if (key === "visao") syncDashboardMounts();
    if (key === "pontos") syncDataMounts();
    if (["os", "frota", "comercial", "financeiro", "telemetria"].includes(key)) syncWorkspaceMounts(key === "telemetria" ? "fila" : key);
    if (key === "usuarios") syncUsers();
  }

  function openAdmin() {
    if (!adminScreen) return;
    setActiveAdmin(activeAdmin);
    syncProfile();
    adminScreen.classList.add("admin-open");
    document.body.classList.add("admin-mode");
    adminWhats?.classList.remove("hidden");
    window.scrollTo(0, 0);
  }

  function closeAdmin() {
    if (!adminScreen) return;
    restoreMovedNodes();
    adminScreen.classList.remove("admin-open");
    document.body.classList.remove("admin-mode");
    adminWhats?.classList.add("hidden");
  }


  openBtn?.addEventListener("click", openAdmin);
  closeBtn?.addEventListener("click", closeAdmin);
  backBtn?.addEventListener("click", closeAdmin);
  navBtns.forEach((btn) => btn.addEventListener("click", () => setActiveAdmin(btn.dataset.admin)));
  window.addEventListener("garra:auth-state", syncProfile);
  window.addEventListener("keydown", (event) => {
    const modalOpen = !document.getElementById("modal")?.classList.contains("hidden");
    if (event.key === "Escape" && adminScreen?.classList.contains("admin-open") && !modalOpen) closeAdmin();
  });

  userFilter?.addEventListener("input", () => renderUsers(userFilter.value));
  addUserBtn?.addEventListener("click", () => {
    const stamp = Date.now().toString().slice(-6);
    const users = loadUsers();
    users.unshift({ name: `Operador ${stamp}`, email: `operador.${stamp}@garraonline.com.br`, role: "Operador" });
    saveUsers(users);
    renderUsers(userFilter?.value || "");
  });
  userList?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-remove-user]");
    if (!btn) return;
    const email = btn.getAttribute("data-remove-user");
    const users = loadUsers().filter((user) => user.email !== email);
    saveUsers(users);
    renderUsers(userFilter?.value || "");
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      syncDashboardMounts();
      renderUsers();
    }, { once: true });
  } else {
    syncDashboardMounts();
    renderUsers();
  }
})();
