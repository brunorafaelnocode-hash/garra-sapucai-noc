export class GarraSyncClient {
  constructor(options = {}) {
    this.supabaseUrl = options.supabaseUrl || "";
    this.supabaseAnonKey = options.supabaseAnonKey || "";
    this.tenantId = options.tenantId || "garra-sapucai";
    this.storageKey = options.storageKey || `garra_sync_state_${this.tenantId}`;
    this.state = this.loadLocalState();
  }

  loadLocalState() {
    const empty = {
      tenantId: this.tenantId,
      lastSyncAt: null,
      outbox: [],
      workOrders: [],
      fleetEvents: [],
      commercialRecords: [],
      financialEntries: []
    };
    try {
      const raw = globalThis.localStorage?.getItem(this.storageKey);
      if (!raw) return empty;
      return { ...empty, ...JSON.parse(raw) };
    } catch {
      return empty;
    }
  }

  saveLocalState() {
    try {
      globalThis.localStorage?.setItem(this.storageKey, JSON.stringify(this.state));
    } catch {
      // ignora em ambiente sem storage
    }
  }

  makeSyncId(table) {
    const rnd = Math.random().toString(36).slice(2, 10);
    return `${table}_${Date.now()}_${rnd}`;
  }

  enqueueOp(table, payload = {}) {
    const clientSyncId = payload.client_sync_id || this.makeSyncId(table);
    const record = {
      ...payload,
      tenant_id: payload.tenant_id || this.tenantId,
      client_sync_id: clientSyncId,
      updated_at: payload.updated_at || new Date().toISOString()
    };
    const existingIdx = this.state.outbox.findIndex(
      (item) => item.client_sync_id === clientSyncId || item.record?.client_sync_id === clientSyncId
    );
    const op = { table, client_sync_id: clientSyncId, record, attempts: 0 };
    if (existingIdx >= 0) {
      this.state.outbox[existingIdx] = op;
    } else {
      this.state.outbox.push(op);
    }
    this.saveLocalState();
    return record;
  }

  async flushOutbox(accessToken = "") {
    if (!this.supabaseUrl || !this.supabaseAnonKey) {
      return { synced: 0, pending: this.state.outbox.length, reason: "missing_supabase_credentials" };
    }
    const baseUrl = this.supabaseUrl.replace(/\/+$/, "");
    const remaining = [];
    let synced = 0;

    for (const op of this.state.outbox) {
      try {
        const res = await fetch(`${baseUrl}/rest/v1/${op.table}?on_conflict=client_sync_id`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": this.supabaseAnonKey,
            "Prefer": "resolution=merge-duplicates,return=minimal",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
          },
          body: JSON.stringify(op.record)
        });
        if (res.ok) {
          synced += 1;
        } else {
          remaining.push({ ...op, attempts: (op.attempts || 0) + 1 });
        }
      } catch {
        remaining.push({ ...op, attempts: (op.attempts || 0) + 1 });
      }
    }

    this.state.outbox = remaining;
    if (synced > 0) this.state.lastSyncAt = new Date().toISOString();
    this.saveLocalState();
    return { synced, pending: remaining.length };
  }

  async pullRecords(table, accessToken = "", limit = 50) {
    if (!this.supabaseUrl || !this.supabaseAnonKey) {
      return { ok: false, rows: [], reason: "missing_supabase_credentials" };
    }
    const baseUrl = this.supabaseUrl.replace(/\/+$/, "");
    try {
      const url = `${baseUrl}/rest/v1/${table}?tenant_id=eq.${encodeURIComponent(this.tenantId)}&order=updated_at.desc&limit=${Number(limit) || 50}`;
      const res = await fetch(url, {
        method: "GET",
        headers: {
          "apikey": this.supabaseAnonKey,
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
        }
      });
      if (!res.ok) {
        return { ok: false, rows: [], status: res.status };
      }
      const rows = await res.json();
      return { ok: true, rows: Array.isArray(rows) ? rows : [] };
    } catch (err) {
      return { ok: false, rows: [], error: String(err) };
    }
  }
}

if (typeof window !== 'undefined') { window.GarraSyncOps = window.GarraSyncOps || {}; }
if (typeof window !== 'undefined') { window.GarraSyncClient = window.GarraSyncClient || GarraSyncClient; }
