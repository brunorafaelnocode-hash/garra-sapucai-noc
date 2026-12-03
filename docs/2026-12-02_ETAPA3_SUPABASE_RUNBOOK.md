# ETAPA 3 (75%) - RUNBOOK SUPABASE & SINCRONIA BIDIRECIONAL
- **Data:** 2026-12-02 22:38:02
- **Schema SQL:** docs/supabase_sync_schema.sql

## Passo A - Aplicar Schema no Supabase
1. Abra o SQL Editor do projeto Supabase alvo.
2. Execute o conteudo de docs/supabase_sync_schema.sql.
3. Confirme que as tabelas work_orders, fleet_events, commercial_records e financial_entries possuem coluna client_sync_id UNIQUE e RLS ativo.

## Passo B - Validar Upsert + Pull Sem Duplicidade
1. Enfileirar registro com client_sync_id unico no Site ou no APK.
2. Executar flushOutbox / flush para POST /rest/v1/{table}?on_conflict=client_sync_id.
3. Reenviar o mesmo client_sync_id e confirmar merge/atualizacao sem duplicar linha.
4. Executar pullRecords para confirmar leitura filtrada por tenant_id.
