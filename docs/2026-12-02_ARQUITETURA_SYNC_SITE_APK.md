# ARQUITETURA DE SINCRONIA SITE (GARRA NOC) <-> APK (KOTLIN NATIVO)
- **Data:** 2026-12-02
- **Responsavel:** BRafaelS - Brasilguard Sistemas
- **Backend Comum:** Supabase (PostgreSQL + Auth + RLS + Realtime + Storage) + camada opcional FastAPI

## 1. Contratos de Dados Compartilhados (Site + APK)
- `work_orders`: id, tenant_id, code, client_name, address, lat, lng, status (open, en_route, in_progress, done, approved), assigned_to, notes, attachments_json, updated_at, client_sync_id
- `fleet_events`: id, tenant_id, user_id, vehicle_label, event_type (checkin, checkout, odometer, alert), lat, lng, odometer_km, notes, recorded_at, client_sync_id
- `commercial_records`: id, tenant_id, owner_id, kind (quote, sale, prospect_visit), contact_name, phone, amount_cents, status, summary, next_action_at, updated_at, client_sync_id
- `financial_entries`: id, tenant_id, owner_id, entry_type (income, expense), category, description, amount_cents, occurred_on, source (manual, os, sale, notification_rule), updated_at, client_sync_id

## 2. Paridade de Funcoes: Site vs. APK
- **OS em Campo:** Site cria, atribui, filtra e aprova; APK executa, anexa fotos/laudo por voz, abre rota (`geo:`) e envia atualizacoes offline.
- **Frota e Rota:** Site monitora status e deslocamentos; APK registra check-in, hodometro e ponto GPS em fila offline.
- **Vendas e Prospeccao:** Site acompanha funil, valores e visitas; APK cria orcamentos/PDF, dispara ligacao/WhatsApp e registra visitas offline.
- **Financeiro:** Site exibe consolidado e lancamentos; APK permite lancamento rapido e anexos sincronizados.
