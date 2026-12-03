// Modulo de Operacao Unificada & Sincronia (GARRA NOC <-> APK Kotlin Nativo)
// Suporta persistencia local + sincronizacao REST/Realtime com Supabase via client_sync_id

export class GarraSyncClient {
  constructor({ supabaseUrl = "", supabaseAnonKey = "", tenantId = "garra-sapucai" } = {}) {
    this.supabaseUrl = supabaseUrl.replace(/\/+$/, "");
    this.supabaseAnonKey = supabaseAnonKey;
    this.tenantId = tenantId;
    this.storageKey = `garra_noc_state_${tenantId}`;
    this.state = this.loadLocalState();
  }

  loadLocalState() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      workOrders: [],
      fleetEvents: [],
      commercialRecords: [],
      financialEntries: [],
      outbox: []
    };
  }

  saveLocalState() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.state));
    } catch (_) {}
  }

  enqueueOp(table, payload) {
    const clientSyncId = payload.client_sync_id || `${table}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const record = { ...payload, tenant_id: this.tenantId, client_sync_id: clientSyncId, updated_at: new Date().toISOString() };
    this.state.outbox.push({ table, record, attempts: 0 });
    this.saveLocalState();
    return record;
  }

  async flushOutbox(accessToken = "") {
    if (!this.supabaseUrl || !this.supabaseAnonKey || !this.state.outbox.length) {
      return { synced: 0, pending: this.state.outbox.length };
    }
    const headers = {
      "Content-Type": "application/json",
      "apikey": this.supabaseAnonKey,
      "Prefer": "resolution=merge-duplicates,return=representation"
    };
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

    const remaining = [];
    let synced = 0;

    for (const item of this.state.outbox) {
      try {
        const res = await fetch(
          `${this.supabaseUrl}/rest/v1/${item.table}?on_conflict=client_sync_id`,
          { method: "POST", headers, body: JSON.stringify(item.record) }
        );
        if (res.ok) {
          synced += 1;
        } else {
          remaining.push({ ...item, attempts: item.attempts + 1 });
        }
      } catch (_) {
        remaining.push({ ...item, attempts: item.attempts + 1 });
      }
    }

    this.state.outbox = remaining;
    this.saveLocalState();
    return { synced, pending: remaining.length };
  }
}
