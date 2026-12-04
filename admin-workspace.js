/**
 * GARRA ON LINE - Workspace administrativo (ciclo de vida de OS, gaveta lateral,
 * toolbar padronizada e integracao entre modulos).
 * Nao altera app.js / ops-workspace.js: consome a API publica exposta em window.GARRA_OPS_WORKSPACE.
 */
(() => {
  "use strict";

  const OS_KEY = "garra_admin_os_v1";
  const QUEUE_BADGE_ID = "admin-queue-badge";

  const STATUS = {
    aberta: { label: "Aberta", next: "agendada", action: "Agendar", tone: "info" },
    agendada: { label: "Agendada", next: "em_execucao", action: "Iniciar execucao", tone: "warn" },
    em_execucao: { label: "Em execucao", next: "concluida", action: "Concluir", tone: "run" },
    pausada: { label: "Pausada", next: "em_execucao", action: "Retomar", tone: "warn" },
    concluida: { label: "Concluida", next: "faturada", action: "Faturar", tone: "ok" },
    faturada: { label: "Faturada", next: null, action: "", tone: "ok" },
    cancelada: { label: "Cancelada", next: null, action: "", tone: "off" }
  };
  const FLOW = ["aberta", "agendada", "em_execucao", "concluida", "faturada"];

  const el = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function loadOs() {
    try {
      const parsed = JSON.parse(localStorage.getItem(OS_KEY) || "");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveOs(list) {
    localStorage.setItem(OS_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("garra:os-changed", { detail: { count: list.length } }));
  }

  function formatMoney(cents) {
    return ((Number(cents) || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function formatWhen(iso) {
    if (!iso) return "-";
    try { return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }); }
    catch (_) { return iso; }
  }

  let osList = loadOs();
  let osFilter = "";
  let osStatusFilter = "";
  let selectedOsId = null;

  /* ---------------- Integracao cross-modulo (workspace de campo) ---------------- */

  function workspace() {
    return window.GARRA_OPS_WORKSPACE || null;
  }

  function crossModule(eventType, os, detail) {
    const ws = workspace();
    const links = os.linked || (os.linked = {});
    try {
      if (eventType === "fleet" && ws?.createFleetEvent) {
        const rec = ws.createFleetEvent({
          vehicleLabel: os.technician ? `VTR ${os.technician}` : "Equipe de campo",
          eventType: "checkin",
          odometerKm: 0,
          notes: `OS ${os.code} - ${detail || ""}`.trim()
        });
        links.fleet = links.fleet || [];
        links.fleet.push(rec.client_sync_id);
      }
      if (eventType === "financeiro" && ws?.createFinancialEntry) {
        const rec = ws.createFinancialEntry({
          entryType: "income",
          category: "OS",
          description: `OS ${os.code} - ${os.clientName}`,
          amountCents: Number(os.valorCents) || 0
        });
        links.financeiro = links.financeiro || [];
        links.financeiro.push(rec.client_sync_id);
      }
      if (eventType === "comercial" && ws?.createCommercialRecord) {
        const rec = ws.createCommercialRecord({
          kind: "order",
          contactName: os.clientName,
          phone: "",
          amountCents: Number(os.valorCents) || 0,
          summary: `Origem: OS ${os.code}`
        });
        links.comercial = links.comercial || [];
        links.comercial.push(rec.client_sync_id);
      }
    } catch (_) {
      // workspace ainda nao montado: integracao fica para a proxima acao
    }
  }

  function refreshQueueBadge() {
    const badge = el(QUEUE_BADGE_ID);
    if (!badge) return;
    let pending = 0;
    try {
      const state = JSON.parse(localStorage.getItem("garra_sync_state_garra-sapucai") || "{}");
      pending = Array.isArray(state.outbox) ? state.outbox.length : 0;
    } catch (_) { pending = 0; }
    badge.textContent = `Fila: ${pending}`;
  }

  /* ---------------- Ciclo de vida de OS ---------------- */

  function createOs({ code, clientName, address, technician, scheduledFor, priority, valorCents, notes }) {
    const safeCode = code || `OS-${new Date().getFullYear()}-${String(osList.length + 1).padStart(4, "0")}`;
    const now = new Date().toISOString();
    const os = {
      id: uid("os"),
      code: safeCode,
      clientName: clientName || "-",
      address: address || "Nova Iguacu, RJ",
      technician: technician || "",
      scheduledFor: scheduledFor || "",
      priority: priority || "media",
      valorCents: Number(valorCents) || 0,
      notes: notes || "",
      status: "aberta",
      createdAt: now,
      updatedAt: now,
      history: [{ status: "aberta", at: now, note: "OS criada no painel administrativo" }],
      checklist: [
        { label: "Materiais separados", done: false },
        { label: "Equipe acionada", done: false },
        { label: "Checklist de campo concluido", done: false },
        { label: "Cliente validou o servico", done: false }
      ],
      linked: { fleet: [], financeiro: [], comercial: [] }
    };
    osList.unshift(os);
    saveOs(osList);
    crossModule("comercial", os, "abertura de OS"); // registro comercial vinculado a abertura
    return os;
  }

  function findOs(id) {
    return osList.find((o) => o.id === id) || null;
  }

  function advanceOs(id, note) {
    const os = findOs(id);
    if (!os) return null;
    const def = STATUS[os.status];
    if (!def?.next) return null;
    const from = os.status;
    const to = def.next;
    os.status = to;
    os.updatedAt = new Date().toISOString();
    os.history.push({ status: to, at: os.updatedAt, note: note || `Avanco: ${STATUS[from].label} -> ${STATUS[to].label}` });

    if (to === "agendada" && os.scheduledFor) {
      os.history.push({ status: to, at: os.updatedAt, note: `Agenda registrada: ${os.scheduledFor}` });
    }
    if (to === "em_execucao") crossModule("fleet", os, "checkin da equipe");
    if (to === "concluida") crossModule("financeiro", os, "receita da OS concluida");
    saveOs(osList);
    return os;
  }

  function pauseOs(id, note) {
    const os = findOs(id);
    if (!os || os.status !== "em_execucao") return null;
    os.status = "pausada";
    os.updatedAt = new Date().toISOString();
    os.history.push({ status: "pausada", at: os.updatedAt, note: note || "Execucao pausada pela equipe" });
    saveOs(osList);
    return os;
  }

  function cancelOs(id, note) {
    const os = findOs(id);
    if (!os || ["faturada", "cancelada"].includes(os.status)) return null;
    os.status = "cancelada";
    os.updatedAt = new Date().toISOString();
    os.history.push({ status: "cancelada", at: os.updatedAt, note: note || "OS cancelada pelo administrador" });
    saveOs(osList);
    return os;
  }

  function toggleChecklist(osId, index) {
    const os = findOs(osId);
    if (!os || !os.checklist?.[index]) return;
    os.checklist[index].done = !os.checklist[index].done;
    os.updatedAt = new Date().toISOString();
    saveOs(osList);
  }

  /* ---------------- Renderizacao: painel de OS ---------------- */

  function filteredOs() {
    const term = osFilter.trim().toLowerCase();
    return osList.filter((os) => {
      const okStatus = !osStatusFilter || os.status === osStatusFilter;
      const okTerm = !term || [os.code, os.clientName, os.address, os.technician, os.notes].join(" ").toLowerCase().includes(term);
      return okStatus && okTerm;
    });
  }

  function osKpis() {
    const by = { aberta: 0, agendada: 0, em_execucao: 0, concluida: 0, faturada: 0, cancelada: 0 };
    let faturado = 0, pipeline = 0;
    for (const os of osList) {
      by[os.status] = (by[os.status] || 0) + 1;
      if (os.status === "faturada") faturado += Number(os.valorCents) || 0;
      if (!["faturada", "cancelada"].includes(os.status)) pipeline += Number(os.valorCents) || 0;
    }
    return { by, faturado, pipeline, total: osList.length };
  }

  function statusPill(status) {
    const def = STATUS[status] || { label: status, tone: "off" };
    return `<span class="os-pill os-pill-${def.tone}">${esc(def.label)}</span>`;
  }

  function renderOsPanel() {
    const kpiMount = el("admin-os-kpis");
    const listMount = el("admin-os-list");
    if (!listMount) return;
    const kpis = osKpis();
    if (kpiMount) {
      kpiMount.innerHTML = `
        <div class="os-kpi"><span>Total</span><strong>${kpis.total}</strong></div>
        <div class="os-kpi"><span>Abertas</span><strong>${kpis.by.aberta}</strong></div>
        <div class="os-kpi"><span>Agendadas</span><strong>${kpis.by.agendada}</strong></div>
        <div class="os-kpi"><span>Em execucao</span><strong>${kpis.by.em_execucao}</strong></div>
        <div class="os-kpi"><span>Concluidas</span><strong>${kpis.by.concluida}</strong></div>
        <div class="os-kpi"><span>Faturado</span><strong>${esc(formatMoney(kpis.faturado))}</strong></div>
        <div class="os-kpi"><span>Pipeline</span><strong>${esc(formatMoney(kpis.pipeline))}</strong></div>`;
    }

    const rows = filteredOs();
    listMount.innerHTML = rows.length ? rows.map((os) => {
      const def = STATUS[os.status] || {};
      const done = (os.checklist || []).filter((c) => c.done).length;
      return `
        <article class="os-card" data-os-id="${esc(os.id)}">
          <header class="os-card-head">
            <div>
              <div class="os-code">${esc(os.code)}</div>
              <div class="os-client">${esc(os.clientName)}</div>
            </div>
            ${statusPill(os.status)}
          </header>
          <div class="os-meta">
            <span>${esc(os.address)}</span>
            <span>${os.technician ? `Tecnico: ${esc(os.technician)}` : "Sem tecnico"}</span>
            <span>${os.scheduledFor ? `Agenda: ${esc(os.scheduledFor)}` : "Sem agenda"}</span>
            <span>${esc(formatMoney(os.valorCents))}</span>
            <span>Checklist: ${done}/${(os.checklist || []).length}</span>
          </div>
          <footer class="os-card-actions">
            <button type="button" class="garra-btn-primary os-btn-advance" data-advance="${esc(os.id)}" ${def.next ? "" : "disabled"}>${def.action ? def.action : "Fluxo encerrado"}</button>
            <button type="button" class="garra-btn os-btn-pause" data-pause="${esc(os.id)}" ${os.status === "em_execucao" ? "" : "disabled"}>Pausar</button>
            <button type="button" class="garra-btn os-btn-cancel" data-cancel="${esc(os.id)}" ${def.next ? "" : "disabled"}>Cancelar</button>
            <button type="button" class="garra-btn os-btn-details" data-details="${esc(os.id)}">Detalhes</button>
          </footer>
        </article>`;
    }).join("") : `<div class="admin-empty">Nenhuma OS encontrada. Use "Nova OS" para iniciar o fluxo.</div>`;
  }

  function renderOsFilters() {
    const chips = el("admin-os-status-chips");
    if (!chips) return;
    const all = [["", "Todas"], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])];
    chips.innerHTML = all.map(([key, label]) => `
      <button type="button" class="admin-chip ${osStatusFilter === key ? "admin-chip-active" : ""}" data-os-status="${esc(key)}">${esc(label)}</button>`).join("");
  }

  /* ---------------- Gaveta lateral (detalhes da OS) ---------------- */

  function drawerEl() { return el("admin-drawer"); }
  function drawerBackdrop() { return el("admin-drawer-backdrop"); }

  function renderDrawer() {
    const drawer = drawerEl();
    if (!drawer) return;
    const os = selectedOsId ? findOs(selectedOsId) : null;
    if (!os) {
      drawer.innerHTML = `<div class="admin-empty">Selecione uma OS para ver os detalhes.</div>`;
      return;
    }
    const def = STATUS[os.status] || {};
    const timeline = (os.history || []).slice().reverse().map((h) => `
      <li class="os-timeline-item os-timeline-${esc(h.status)}">
        <div class="os-timeline-dot"></div>
        <div>
          <div class="os-timeline-status">${esc((STATUS[h.status] || { label: h.status }).label)}</div>
          <div class="os-timeline-when">${esc(formatWhen(h.at))}</div>
          ${h.note ? `<div class="os-timeline-note">${esc(h.note)}</div>` : ""}
        </div>
      </li>`).join("");
    const checklist = (os.checklist || []).map((c, idx) => `
      <li>
        <label class="os-check ${c.done ? "os-check-done" : ""}">
          <input type="checkbox" data-check="${esc(os.id)}" data-index="${idx}" ${c.done ? "checked" : ""} />
          <span>${esc(c.label)}</span>
        </label>
      </li>`).join("");
    const links = os.linked || {};
    drawer.innerHTML = `
      <header class="admin-drawer-head">
        <div>
          <div class="os-code">${esc(os.code)}</div>
          <div class="os-client">${esc(os.clientName)}</div>
        </div>
        <button type="button" class="garra-chip" id="admin-drawer-close">Fechar</button>
      </header>
      <div class="admin-drawer-body">
        <div class="admin-drawer-block">
          ${statusPill(os.status)}
          <div class="os-meta" style="margin-top:10px;">
            <span>Endereco: ${esc(os.address)}</span>
            <span>Tecnico: ${os.technician ? esc(os.technician) : "nao definido"}</span>
            <span>Agenda: ${os.scheduledFor ? esc(os.scheduledFor) : "nao definida"}</span>
            <span>Prioridade: ${esc(os.priority)}</span>
            <span>Valor: ${esc(formatMoney(os.valorCents))}</span>
            <span>Criada em: ${esc(formatWhen(os.createdAt))}</span>
            <span>Atualizada em: ${esc(formatWhen(os.updatedAt))}</span>
          </div>
        </div>
        <div class="admin-drawer-block">
          <h4>Fluxo</h4>
          <button type="button" class="garra-btn-primary admin-drawer-advance" data-advance="${esc(os.id)}" ${def.next ? "" : "disabled"}>${def.action || "Fluxo encerrado"}</button>
          <div class="admin-drawer-flow">${FLOW.map((s) => `<span class="${os.status === s ? "os-flow-on" : ""}">${esc((STATUS[s] || {}).label || s)}</span>`).join('<i aria-hidden="true">&#8594;</i>')}</div>
          <div class="admin-drawer-row">
            <button type="button" class="garra-btn" data-pause="${esc(os.id)}" ${os.status === "em_execucao" ? "" : "disabled"}>Pausar</button>
            <button type="button" class="garra-btn" data-cancel="${esc(os.id)}" ${def.next ? "" : "disabled"}>Cancelar OS</button>
          </div>
        </div>
        <div class="admin-drawer-block">
          <h4>Checklist de campo</h4>
          <ul class="os-checklist">${checklist}</ul>
        </div>
        <div class="admin-drawer-block">
          <h4>Historico / timeline</h4>
          <ul class="os-timeline">${timeline}</ul>
        </div>
        <div class="admin-drawer-block">
          <h4>Integracao entre modulos</h4>
          <ul class="os-links">
            <li>Comercial: <strong>${(links.comercial || []).length}</strong> registro(s)</li>
            <li>Frota: <strong>${(links.fleet || []).length}</strong> evento(s)</li>
            <li>Financeiro: <strong>${(links.financeiro || []).length}</strong> lancamento(s)</li>
          </ul>
          <p class="admin-intro">Registros criados automaticamente no workspace de campo (fila offline-first com <code>client_sync_id</code>).</p>
        </div>
      </div>`;
  }

  function openDrawer(osId) {
    selectedOsId = osId;
    renderDrawer();
    drawerEl()?.classList.add("admin-drawer-open");
    drawerBackdrop()?.classList.remove("hidden");
    drawerEl()?.setAttribute("aria-hidden", "false");
  }

  function closeDrawer() {
    selectedOsId = null;
    drawerEl()?.classList.remove("admin-drawer-open");
    drawerBackdrop()?.classList.add("hidden");
    drawerEl()?.setAttribute("aria-hidden", "true");
  }

  /* ---------------- Toolbar padronizada ---------------- */

  function renderToolbar() {
    const host = el("admin-toolbar");
    if (!host) return;
    host.innerHTML = `
      <input id="admin-toolbar-search" class="admin-toolbar-search" type="search"
        placeholder="Buscar OS, cliente, tecnico, ponto CFTV..." value="${esc(osFilter)}" />
      <div class="admin-toolbar-actions">
        <button type="button" class="admin-chip" id="${QUEUE_BADGE_ID}">Fila: 0</button>
        <button type="button" class="admin-chip" id="admin-toolbar-refresh">Atualizar</button>
        <button type="button" class="garra-btn-primary" id="admin-os-new">Nova OS</button>
      </div>`;
  }

  function refreshAll() {
    renderToolbar();
    renderOsFilters();
    renderOsPanel();
    renderDrawer();
    refreshQueueBadge();
  }

  /* ---------------- Formulario de nova OS ---------------- */

  function openNewOsForm() {
    const host = el("admin-os-form");
    if (!host) return;
    const nextCode = `OS-${new Date().getFullYear()}-${String(osList.length + 1).padStart(4, "0")}`;
    host.classList.remove("hidden");
    host.innerHTML = `
      <form id="admin-os-create-form" class="admin-toolbar" style="align-items:end;">
        <label class="os-field"><span>Codigo</span><input class="garra-input" name="code" value="${esc(nextCode)}" required /></label>
        <label class="os-field"><span>Cliente</span><input class="garra-input" name="clientName" placeholder="Nome do cliente" required /></label>
        <label class="os-field"><span>Endereco</span><input class="garra-input" name="address" placeholder="Local do servico" /></label>
        <label class="os-field"><span>Tecnico</span><input class="garra-input" name="technician" placeholder="Tecnico responsavel" /></label>
        <label class="os-field"><span>Agenda</span><input class="garra-input" name="scheduledFor" type="date" /></label>
        <label class="os-field"><span>Prioridade</span>
          <select class="garra-input" name="priority"><option value="baixa">Baixa</option><option value="media" selected>Media</option><option value="alta">Alta</option></select>
        </label>
        <label class="os-field"><span>Valor (R$)</span><input class="garra-input" name="valor" type="number" min="0" step="0.01" value="0" /></label>
        <label class="os-field os-field-wide"><span>Observacoes</span><input class="garra-input" name="notes" placeholder="Escopo, materiais, observacoes..." /></label>
        <div class="admin-toolbar-actions">
          <button type="submit" class="garra-btn-primary">Criar OS</button>
          <button type="button" class="garra-btn" id="admin-os-form-cancel">Cancelar</button>
        </div>
      </form>`;
    el("admin-os-form-cancel")?.addEventListener("click", () => {
      host.classList.add("hidden");
      host.innerHTML = "";
    });
    host.querySelector("#admin-os-create-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = new FormData(event.target);
      const os = createOs({
        code: String(fd.get("code") || "").trim(),
        clientName: String(fd.get("clientName") || "").trim(),
        address: String(fd.get("address") || "").trim(),
        technician: String(fd.get("technician") || "").trim(),
        scheduledFor: String(fd.get("scheduledFor") || ""),
        priority: String(fd.get("priority") || "media"),
        valorCents: Math.round((parseFloat(String(fd.get("valor") || "0").replace(",", ".")) || 0) * 100),
        notes: String(fd.get("notes") || "").trim()
      });
      host.classList.add("hidden");
      host.innerHTML = "";
      openDrawer(os.id);
      refreshAll();
    });
  }

  /* ---------------- Eventos ---------------- */

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    if (target.closest("#admin-os-new")) { openNewOsForm(); return; }

    const advanceBtn = target.closest("[data-advance]");
    if (advanceBtn) {
      const os = advanceOs(advanceBtn.getAttribute("data-advance"));
      if (os) { refreshAll(); openDrawer(os.id); }
      return;
    }
    const pauseBtn = target.closest("[data-pause]");
    if (pauseBtn) {
      const id = pauseBtn.getAttribute("data-pause");
      pauseOs(id);
      refreshAll();
      if (selectedOsId === id) openDrawer(id);
      return;
    }
    const cancelBtn = target.closest("[data-cancel]");
    if (cancelBtn) {
      cancelOs(cancelBtn.getAttribute("data-cancel"));
      refreshAll();
      return;
    }
    const detailsBtn = target.closest("[data-details]");
    if (detailsBtn) { openDrawer(detailsBtn.getAttribute("data-details")); return; }

    const statusChip = target.closest("[data-os-status]");
    if (statusChip) {
      osStatusFilter = statusChip.getAttribute("data-os-status") || "";
      renderOsFilters();
      renderOsPanel();
      return;
    }

    const check = target.closest("input[data-check]");
    if (check instanceof HTMLInputElement) {
      toggleChecklist(check.getAttribute("data-check"), Number(check.getAttribute("data-index")));
      renderDrawer();
      renderOsPanel();
      return;
    }

    if (target.closest("#admin-drawer-close") || target === drawerBackdrop()) { closeDrawer(); return; }
    if (target.closest("#admin-toolbar-refresh")) { refreshAll(); return; }

    const card = target.closest(".os-card[data-os-id]");
    if (card && !target.closest("button")) openDrawer(card.getAttribute("data-os-id"));
  });

  document.addEventListener("input", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.id === "admin-toolbar-search") {
      osFilter = target.value || "";
      renderOsPanel();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && drawerEl()?.classList.contains("admin-drawer-open")) closeDrawer();
  });

  window.addEventListener("garra:auth-state", refreshAll);
  window.addEventListener("garra:os-changed", refreshQueueBadge);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refreshAll, { once: true });
  } else {
    refreshAll();
  }

  // API publica para testes E2E e integracao futura
  window.GARRA_ADMIN_WORKSPACE = {
    createOs,
    advanceOs,
    pauseOs,
    cancelOs,
    listOs: () => osList.slice(),
    openDrawer,
    closeDrawer,
    openNewOsForm,
    refreshAll
  };
})();
