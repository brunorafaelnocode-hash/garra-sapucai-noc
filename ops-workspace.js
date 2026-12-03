import { GarraSyncClient } from "./sync-ops-module.js";

export function createGarraWorkspace(options = {}) {
  const client = new GarraSyncClient({
    supabaseUrl: options.supabaseUrl || "",
    supabaseAnonKey: options.supabaseAnonKey || "",
    tenantId: options.tenantId || "garra-sapucai"
  });

  let activeTab = "os";
  let filterText = "";
  let statusMessage = "Pronto para operar (offline-first com client_sync_id).";

  function addToList(listName, table, payload) {
    const rec = client.enqueueOp(table, payload);
    if (!Array.isArray(client.state[listName])) client.state[listName] = [];
    client.state[listName].unshift(rec);
    client.saveLocalState();
    statusMessage = `Registrado em ${table} (${rec.client_sync_id}). Fila pendente: ${client.state.outbox.length}.`;
    return rec;
  }

  function createWorkOrder({ code, clientName, address, status = "open", notes = "" }) {
    return addToList("workOrders", "work_orders", {
      code,
      client_name: clientName,
      address,
      status,
      notes
    });
  }

  function createFleetEvent({ vehicleLabel, eventType = "checkin", odometerKm = 0, notes = "" }) {
    return addToList("fleetEvents", "fleet_events", {
      vehicle_label: vehicleLabel,
      event_type: eventType,
      odometer_km: Number(odometerKm) || 0,
      notes
    });
  }

  function createCommercialRecord({ kind = "quote", contactName, phone = "", amountCents = 0, summary = "" }) {
    return addToList("commercialRecords", "commercial_records", {
      kind,
      contact_name: contactName,
      phone,
      amount_cents: Number(amountCents) || 0,
      status: "open",
      summary
    });
  }

  function createFinancialEntry({ entryType = "income", category = "OS", description, amountCents = 0, source = "manual" }) {
    return addToList("financialEntries", "financial_entries", {
      entry_type: entryType,
      category,
      description,
      amount_cents: Number(amountCents) || 0,
      source
    });
  }

  function formatMoney(cents) {
    const val = (Number(cents) || 0) / 100;
    return val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function matchesFilter(obj) {
    if (!filterText.trim()) return true;
    return JSON.stringify(obj).toLowerCase().includes(filterText.trim().toLowerCase());
  }

  function renderItemsList() {
    const mapTab = {
      os: { list: client.state.workOrders || [], label: "OS em Campo" },
      frota: { list: client.state.fleetEvents || [], label: "Frota & Deslocamento" },
      comercial: { list: client.state.commercialRecords || [], label: "Vendas & Prospeccao" },
      financeiro: { list: client.state.financialEntries || [], label: "Financeiro" },
      fila: { list: client.state.outbox || [], label: "Fila de Sincronia (Outbox)" }
    };
    const current = mapTab[activeTab] || mapTab.os;
    const items = current.list.filter(matchesFilter);

    if (!items.length) {
      return `<div style="padding:12px;border:1px dashed #475569;border-radius:8px;color:#94a3b8;">Nenhum registro encontrado em <strong>${current.label}</strong>. Use o formulario acima ou os atalhos rapidos para criar.</div>`;
    }

    return items.map((item) => {
      const rec = item.record || item;
      const syncId = rec.client_sync_id || item.client_sync_id || "-";
      const title = rec.code || rec.vehicle_label || rec.contact_name || rec.description || item.table || "Registro";
      const sub = [
        rec.client_name ? `Cliente: ${rec.client_name}` : "",
        rec.address ? `Local: ${rec.address}` : "",
        rec.status ? `Status: ${rec.status}` : "",
        rec.event_type ? `Evento: ${rec.event_type} (${rec.odometer_km || 0} km)` : "",
        typeof rec.amount_cents === "number" ? `Valor: ${formatMoney(rec.amount_cents)}` : "",
        rec.summary || rec.notes || ""
      ].filter(Boolean).join(" | ");

      return `
        <div style="padding:10px 12px;border:1px solid #334155;border-radius:8px;background:#111827;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-weight:700;color:#f8fafc;">${title}</div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:2px;">${sub || "Sem detalhes adicionais"}</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:4px;">sync_id: <code>${syncId}</code></div>
          </div>
          <div style="font-size:11px;color:#38bdf8;align-self:center;">${item.table || activeTab.toUpperCase()}</div>
        </div>
      `;
    }).join("");
  }

  function renderInto(containerEl) {
    if (!containerEl) return;

    const counts = {
      os: (client.state.workOrders || []).length,
      frota: (client.state.fleetEvents || []).length,
      comercial: (client.state.commercialRecords || []).length,
      financeiro: (client.state.financialEntries || []).length,
      fila: (client.state.outbox || []).length
    };

    containerEl.innerHTML = `
      <div style="display:grid;gap:14px;margin-top:12px;font-family:system-ui,sans-serif;color:#f8fafc;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;">
          <div style="padding:10px;border:1px solid #334155;border-radius:8px;background:#111827;">
            <div style="font-size:11px;color:#94a3b8;">OS Campo</div>
            <div style="font-size:18px;font-weight:700;">${counts.os}</div>
          </div>
          <div style="padding:10px;border:1px solid #334155;border-radius:8px;background:#111827;">
            <div style="font-size:11px;color:#94a3b8;">Frota</div>
            <div style="font-size:18px;font-weight:700;">${counts.frota}</div>
          </div>
          <div style="padding:10px;border:1px solid #334155;border-radius:8px;background:#111827;">
            <div style="font-size:11px;color:#94a3b8;">Comercial</div>
            <div style="font-size:18px;font-weight:700;">${counts.comercial}</div>
          </div>
          <div style="padding:10px;border:1px solid #334155;border-radius:8px;background:#111827;">
            <div style="font-size:11px;color:#94a3b8;">Financeiro</div>
            <div style="font-size:18px;font-weight:700;">${counts.financeiro}</div>
          </div>
          <div style="padding:10px;border:1px solid #334155;border-radius:8px;background:#111827;">
            <div style="font-size:11px;color:#94a3b8;">Fila Pendente</div>
            <div style="font-size:18px;font-weight:700;color:#38bdf8;">${counts.fila}</div>
          </div>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button type="button" data-tab="os" style="padding:6px 10px;border-radius:6px;border:1px solid #475569;background:${activeTab === "os" ? "#2563eb" : "#1e293b"};color:#fff;cursor:pointer;">OS (${counts.os})</button>
          <button type="button" data-tab="frota" style="padding:6px 10px;border-radius:6px;border:1px solid #475569;background:${activeTab === "frota" ? "#2563eb" : "#1e293b"};color:#fff;cursor:pointer;">Frota (${counts.frota})</button>
          <button type="button" data-tab="comercial" style="padding:6px 10px;border-radius:6px;border:1px solid #475569;background:${activeTab === "comercial" ? "#2563eb" : "#1e293b"};color:#fff;cursor:pointer;">Comercial (${counts.comercial})</button>
          <button type="button" data-tab="financeiro" style="padding:6px 10px;border-radius:6px;border:1px solid #475569;background:${activeTab === "financeiro" ? "#2563eb" : "#1e293b"};color:#fff;cursor:pointer;">Financeiro (${counts.financeiro})</button>
          <button type="button" data-tab="fila" style="padding:6px 10px;border-radius:6px;border:1px solid #475569;background:${activeTab === "fila" ? "#2563eb" : "#1e293b"};color:#fff;cursor:pointer;">Fila / Sync (${counts.fila})</button>
          <input id="garra-filter-input" type="text" value="${String(filterText).replace(/"/g, "&quot;")}" placeholder="Filtrar registros..." style="margin-left:auto;padding:6px 10px;border-radius:6px;border:1px solid #475569;background:#0f172a;color:#f8fafc;" />
        </div>

        <form id="garra-quick-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;padding:10px;border:1px solid #334155;border-radius:8px;background:#0f172a;">
          <input name="titulo" type="text" placeholder="Codigo OS / VTR / Cliente / Descricao" required style="padding:6px 8px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#fff;" />
          <input name="extra" type="text" placeholder="Local / Evento / Valor R$" style="padding:6px 8px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#fff;" />
          <button type="submit" style="padding:6px 12px;border-radius:6px;border:0;background:#16a34a;color:#fff;font-weight:600;cursor:pointer;">Salvar na Aba Atual</button>
          <button type="button" data-action="sync" style="padding:6px 12px;border-radius:6px;border:0;background:#0284c7;color:#fff;font-weight:600;cursor:pointer;">Sincronizar Fila (${counts.fila})</button>
        </form>

        <div style="font-size:12px;color:#38bdf8;">${statusMessage}</div>
        <div style="display:grid;gap:8px;">${renderItemsList()}</div>
      </div>
    `;

    containerEl.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.getAttribute("data-tab");
        renderInto(containerEl);
      });
    });

    containerEl.querySelector("#garra-filter-input")?.addEventListener("input", (e) => {
      filterText = e.target.value || "";
      renderInto(containerEl);
    });

    containerEl.querySelector("#garra-quick-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const titulo = String(fd.get("titulo") || "").trim();
      const extra = String(fd.get("extra") || "").trim();
      if (!titulo) return;

      if (activeTab === "frota") {
        createFleetEvent({ vehicleLabel: titulo, eventType: extra || "checkin", odometerKm: 0 });
      } else if (activeTab === "comercial") {
        const cents = Math.round((parseFloat(extra.replace(",", ".")) || 0) * 100);
        createCommercialRecord({ kind: "quote", contactName: titulo, amountCents: cents, summary: extra });
      } else if (activeTab === "financeiro") {
        const cents = Math.round((parseFloat(extra.replace(",", ".")) || 0) * 100);
        createFinancialEntry({ entryType: "income", category: "OS", description: titulo, amountCents: cents });
      } else {
        createWorkOrder({ code: titulo, clientName: titulo, address: extra || "Nova Iguacu, RJ", status: "open" });
      }
      renderInto(containerEl);
    });

    containerEl.querySelector('[data-action="sync"]')?.addEventListener("click", async () => {
      const res = await client.flushOutbox(options.accessToken || "");
      statusMessage = res.reason
        ? `Fila local mantida (${res.pending} pendentes) — configure URL/Key do Supabase para envio remoto.`
        : `Sincronizado: ${res.synced} | Pendentes: ${res.pending}`;
      renderInto(containerEl);
    });
  }

  return {
    client,
    createWorkOrder,
    createFleetEvent,
    createCommercialRecord,
    createFinancialEntry,
    renderInto
  };
}
