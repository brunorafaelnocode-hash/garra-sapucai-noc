import { GarraSyncClient } from "./sync-ops-module.js";

export function createGarraWorkspace(options = {}) {
  const client = new GarraSyncClient({
    supabaseUrl: options.supabaseUrl || "",
    supabaseAnonKey: options.supabaseAnonKey || "",
    tenantId: options.tenantId || "garra-sapucai"
  });

  function createWorkOrder({ code, clientName, address, status = "open", notes = "" }) {
    const rec = client.enqueueOp("work_orders", {
      code,
      client_name: clientName,
      address,
      status,
      notes
    });
    client.state.workOrders.push(rec);
    client.saveLocalState();
    return rec;
  }

  function createFleetEvent({ vehicleLabel, eventType = "checkin", odometerKm = 0, notes = "" }) {
    const rec = client.enqueueOp("fleet_events", {
      vehicle_label: vehicleLabel,
      event_type: eventType,
      odometer_km: Number(odometerKm) || 0,
      notes
    });
    client.state.fleetEvents.push(rec);
    client.saveLocalState();
    return rec;
  }

  function createCommercialRecord({ kind = "quote", contactName, phone = "", amountCents = 0, summary = "" }) {
    const rec = client.enqueueOp("commercial_records", {
      kind,
      contact_name: contactName,
      phone,
      amount_cents: Number(amountCents) || 0,
      status: "open",
      summary
    });
    client.state.commercialRecords.push(rec);
    client.saveLocalState();
    return rec;
  }

  function createFinancialEntry({ entryType = "income", category = "OS", description, amountCents = 0, source = "manual" }) {
    const rec = client.enqueueOp("financial_entries", {
      entry_type: entryType,
      category,
      description,
      amount_cents: Number(amountCents) || 0,
      source
    });
    client.state.financialEntries.push(rec);
    client.saveLocalState();
    return rec;
  }

  function renderInto(containerEl) {
    if (!containerEl) return;
    containerEl.innerHTML = `
      <div style="display:grid;gap:12px;margin-top:10px;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" data-op="os">+ Nova OS Campo</button>
          <button type="button" data-op="frota">+ Check-in Frota</button>
          <button type="button" data-op="comercial">+ Orcamento / Visita</button>
          <button type="button" data-op="financeiro">+ Lancamento Financeiro</button>
          <button type="button" data-op="sync">Sincronizar Fila (${client.state.outbox.length})</button>
        </div>
        <pre id="garra-ops-output" style="font-size:12px;overflow:auto;max-height:220px;padding:8px;border:1px solid #475569;border-radius:6px;">${JSON.stringify(client.state, null, 2)}</pre>
      </div>
    `;

    const outEl = containerEl.querySelector("#garra-ops-output");
    const refresh = () => {
      if (outEl) outEl.textContent = JSON.stringify(client.state, null, 2);
      const btnSync = containerEl.querySelector('[data-op="sync"]');
      if (btnSync) btnSync.textContent = `Sincronizar Fila (${client.state.outbox.length})`;
    };

    containerEl.querySelector('[data-op="os"]')?.addEventListener("click", () => {
      createWorkOrder({
        code: `OS-${Date.now().toString().slice(-4)}`,
        clientName: "Cliente Operacao Sapucai",
        address: "Nova Iguacu, RJ",
        status: "en_route"
      });
      refresh();
    });

    containerEl.querySelector('[data-op="frota"]')?.addEventListener("click", () => {
      createFleetEvent({ vehicleLabel: "VTR-SAPUCAI-01", eventType: "checkin", odometerKm: 15420 });
      refresh();
    });

    containerEl.querySelector('[data-op="comercial"]')?.addEventListener("click", () => {
      createCommercialRecord({ kind: "quote", contactName: "Prospect Comercial", amountCents: 120000, summary: "Proposta inicial" });
      refresh();
    });

    containerEl.querySelector('[data-op="financeiro"]')?.addEventListener("click", () => {
      createFinancialEntry({ entryType: "income", category: "OS", description: "Receita OS", amountCents: 120000 });
      refresh();
    });

    containerEl.querySelector('[data-op="sync"]')?.addEventListener("click", async () => {
      const res = await client.flushOutbox(options.accessToken || "");
      if (outEl) outEl.textContent = JSON.stringify({ syncResult: res, state: client.state }, null, 2);
      refresh();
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
