# INTEGRACAO REA (13 APKs) -> GARRA NOC (OPERACAO SAPUCAI / GARRA ONLINE)
- **Data:** 2026-12-02
- **Responsavel / Assinatura:** BRafaelS - Brasilguard Sistemas
- **Diretorio GARRA NOC Alvo:** C:\BGD\garra-sapucai-preview
- **Fonte REA:** C:\BGD\apks-entrada\analise-rea

## Mapeamento Operacional na GARRA NOC
- **Despacho de Equipes, Frota e OS em Campo (APKs #01, #03, #04, #05, #08, #09, #11, #12):** Alimenta o fluxo de atendimento em campo, check-in/GPS, evidencias de foto/audio/laudo por voz, rotas via intent (geo:/Maps/Waze) e aprovacao biometrica sem dependencia de SDKs pagos ou rastreadores de terceiros.
- **Comercial, Orcamentos e Prospeccao (APKs #10, #13):** Base para geracao de propostas/PDFs, compartilhamento rapido e registro de visitas de campo integrados ao Supabase e FastAPI.
- **Controle Financeiro e Fila Offline Resiliente (APKs #02, #07 e padrao Room + WorkManager):** Mantem operacao local offline em campo com sincronizacao posterior e rastreabilidade financeira/operacional.
- **Politica de Seguranca (DROP):** Remover Pairip DRM, Smartlook, OneSignal, AdServices/AD_ID, chaves de API hardcoded no manifesto e dependencias legadas.

## Indice Auditado dos 13 APKs
# CONSOLIDADO GERAL REA BGD - 13 APKs (AUDITADO)
- **Data:** 2026-12-02
- **Arquitetura Alvo:** Kotlin Nativo (Jetpack Compose / Room / WorkManager / Biometric / PhotoPicker) + Python (FastAPI) + Supabase

01. **DOSSIE TECNICO BGD - APK #01: AllManager.apk** — *Pacote:* br.com.insidesistemas.allmanager (v1.1.16) | *Diretrizes:* **DROP:** Flutter engine, Split APKs, Firebase lock-in, Facebook SDK. | **CLEAN-ROOM (Kotlin Nativo):** Módulo de Check-in/Apontamento de Turno e Solicitações com Room (SQLite) + WorkManager + Supabase (RLS) + FusedLocationProvider.
02. **DOSSIE TECNICO BGD - APK #02: Cadeado de Ouro.apk** — *Pacote:* br.com.insidesistemas.inviolavelcadeadodeouro (v8.1.3 | targetSdk 36) | *Diretrizes:* **DROP:** Flutter engine, Split APKs. | **CLEAN-ROOM (Kotlin Nativo):** Módulo de Evidências Multimídia (CameraX + MediaRecorder + FileProvider), Alertas Boot-Safe (AlarmManager/WorkManager) e captura rápida via ACTION_PROCESS_TEXT.
03. **DOSSIE TECNICO BGD - APK #03: EuGestor - Gestão de OS.apk (27.1 MB)** — *Pacote:* br.com.insidesistemas.eugestor.equipes (v3 / versionCode 28 | targetSdk 35) | *Diretrizes:* **DROP:** OutSystems, Cordova, Firebase, AdServices/GTM, Google Maps API Key paga. | **CLEAN-ROOM (Kotlin Nativo):** Navegação GPS zero-cost via Intent nativo (geo:/Waze/Maps), editor de marcação em fotos de vistoria (Canvas) e compartilhamento via ShareSheet/FileProvider.
04. **DOSSIE TECNICO BGD - APK #04: EuGestor Gestão de OS.apk (3.35 MB)** — *Pacote:* br.com.insidesistemas.eugestor.gestaoos (v2.0.2 | targetSdk 36) | *Diretrizes:* **DROP:** Flutter engine, Split APKs, Google Pairip DRM, Firebase lock-in. | **KEEP / CLEAN-ROOM (Kotlin Nativo):** Padrao de `<queries>` multi-navegador (Maps/Waze/OsmAnd) via Intent zero-cost e captura de texto via ACTION_PROCESS_TEXT.
05. **DOSSIE TECNICO BGD - APK #05: Field Control (1).apk (66.67 MB)** — *Pacote:* com.fieldcontrol.orc (v16.36.17 | targetSdk 36) | *Diretrizes:* **DROP:** Capacitor, TransistorSoft SDK pago, Sentry, Firebase lock-in. | **CLEAN-ROOM (Kotlin Nativo):** GeofencingClient + ActivityRecognitionClient (gratuitos), CameraX + ML Kit Barcode + Lanterna, Room + Keystore/SQLCipher, Media3 Transformer (compressao de video) e BiometricPrompt.
06. **DOSSIE TECNICO BGD - APK #06: Field Control.apk (36.56 MB)** — *Pacote:* com.fieldcontrol.gothmog (v10.9.0 | targetSdk 36) | *Diretrizes:* **DROP TOTAL:** Versao anterior do Field Control (#05 com.fieldcontrol.orc). Todas as capacidades uteis ja foram absorvidas no Dossie #05.
07. **DOSSIE TECNICO BGD - APK #07: Mobills Controle Financeiro (1).apk (35 MB)** — *Pacote:* br.com.gerenciadorfinanceiro.controller (v6.42.2 | targetSdk 36) | *Diretrizes:* **DROP:** Pairip DRM, Split APKs, AdMob, Salesforce MC, Facebook SDK, deteccao de root, Firebase Analytics. | **CLEAN-ROOM (Kotlin Nativo):** NotificationListenerService para captura automatica de Pix/cartoes de bancos BR, Share Sheet (ACTION_SEND) para anexar comprovantes em OS, modelagem Room + Supabase (contas, receitas, despesas, recorrencias, PDF/CSV) e Widget Jetpack Glance.
08. **DOSSIE TECNICO BGD - APK #08: Service Gestão de Frota.apk** — *Pacote:* br.com.inside.gestaofrota (v1.0.9 | targetSdk 36) | *Diretrizes:* **DROP:** Flutter engine, Pairip DRM, Split APKs, OneSignal, Firebase Analytics/Crashlytics. | **CLEAN-ROOM (Kotlin Nativo):** Modulo de Frota acoplado ao ForegroundService de GPS (calculo de km rodado por OS, foto de hodometro/avarias, checklist de veiculo e visualizador nativo de PDFs via FileProvider).
09. **DOSSIE TECNICO BGD - APK #09: Service Gestão de OS (1).apk** — *Pacote:* br.com.inside.osmobile (v2.3.10 | versionCode 98 | targetSdk 36) | *Diretrizes:* **DROP:** Flutter runtime, OneSignal, Firebase Analytics/Crashlytics, AD_ID/AdServices. | **CLEAN-ROOM (Kotlin Nativo):** Ditado de laudo tecnico por voz (SpeechRecognizer), botao de rota direta (geo: Intent para Maps/Waze), BiometricPrompt para assinatura/acesso e CameraX com carimbo de data/GPS nas fotos de evidencia da OS.
10. **DOSSIE TECNICO BGD - APK #10: Service Gestão de Vendas (1).apk** — *Pacote:* br.com.inside.gestaovendas (v1.1.6 | versionCode 23 | targetSdk 36) | *Diretrizes:* **DROP:** Flutter runtime, Pairip DRM, Split APKs, OneSignal. | **CLEAN-ROOM (Kotlin Nativo):** Geracao nativa de Orcamento/Pedido em PDF (PdfDocument) com compartilhamento direto via FileProvider/WhatsApp, atalhos de contato rapido (ACTION_DIAL / wa.me) e reaproveitamento dos motores nativos de voz e GPS.
11. **DOSSIE TECNICO BGD - APK #11: Service OS Mobile.apk** — *Pacote:* air.com.inside.mobos (v3.01.98 | versionCode 1003277 | targetSdk 35) | *Diretrizes:* **DROP:** Stack Cordova/AIR, GTM, OneSignal, Firebase legado, chaves hardcoded. | **CLEAN-ROOM (Kotlin Nativo):** PickMultipleVisualMedia (Photo Picker nativo sem permissao de storage) para multiplas fotos na OS, fila offline Room + WorkManager e alertas de SLA.
12. **DOSSIE TECNICO BGD - APK #12: Service Os Supervisor.apk** — *Pacote:* air.com.inside.mobossuper (v2.01.35 | versionCode 1000072 | targetSdk 35) | *Diretrizes:* **DROP:** Smartlook, Firebase legado, GTM, OneSignal, chaves hardcoded. | **KEEP / CLEAN-ROOM (Kotlin Nativo):** BiometricPrompt nativo para aprovacao/acesso do supervisor e visao unificada por perfil no Supabase.
13. **DOSSIE TECNICO BGD - APK #13: Service Prospect Mobile.apk** — *Pacote:* air.com.inside.mobvendas (v3.06.70 | versionCode 20030888 | targetSdk 35) | *Diretrizes:* **DROP:** Cordova/AIR, OneSignal, org.apache.http.legacy, chaves hardcoded. | **CLEAN-ROOM (Kotlin Nativo):** Discagem via ACTION_DIAL, registro multimidia de visitas e fila offline Room + WorkManager integrada ao Supabase/FastAPI.

## Detalhamento Mesclado Completo dos 13 Dossies
# MESCLAGEM COMPLETA DOS 13 DOSSIÊS REA - PADRÃO BGD
- **Data:** 2026-12-02
- **Diretório:** C:\BGD\apks-entrada\analise-rea
- **Total de Dossiês Mesclados:** 13

---
## [01] 2026-12-02_APK-01_AllManager.md

# DOSSIE TECNICO BGD - APK #01: AllManager.apk
- **Data:** 2026-12-02
- **Pacote:** br.com.insidesistemas.allmanager (v1.1.16)
- **Categoria:** Apontamento de Tempo / Solicitações / Geolocalização em Campo
- **Stack Original:** Flutter (Split APK) + Firebase (Auth, Firestore, Realtime DB, FCM) + Facebook SDK
- **Endpoints Confirmados:** https://allmanager.firebaseio.com | allmanager.appspot.com | Canal: solicitacoes_channel_id
- **Decisao Clean-Room:**
  - **DROP:** Flutter engine, Split APKs, Firebase lock-in, Facebook SDK.
  - **CLEAN-ROOM (Kotlin Nativo):** Módulo de Check-in/Apontamento de Turno e Solicitações com Room (SQLite) + WorkManager + Supabase (RLS) + FusedLocationProvider.

---
## [02] 2026-12-02_APK-02_CadeadoDeOuro.md

# DOSSIE TECNICO BGD - APK #02: Cadeado de Ouro.apk
- **Data:** 2026-12-02
- **Pacote:** br.com.insidesistemas.inviolavelcadeadodeouro (v8.1.3 | targetSdk 36)
- **Categoria:** Coleta de Evidencias em Campo (Foto/Audio/Arquivos) + Alertas Agendados Offline
- **Stack Original:** Flutter (Split APK) + ImagePicker + OpenFile + FlutterLocalNotifications
- **Decisao Clean-Room:**
  - **DROP:** Flutter engine, Split APKs.
  - **CLEAN-ROOM (Kotlin Nativo):** Módulo de Evidências Multimídia (CameraX + MediaRecorder + FileProvider), Alertas Boot-Safe (AlarmManager/WorkManager) e captura rápida via ACTION_PROCESS_TEXT.

---
## [03] 2026-12-02_APK-03_EuGestor_v1.md

# DOSSIE TECNICO BGD - APK #03: EuGestor - Gestão de OS.apk (27.1 MB)
- **Data:** 2026-12-02
- **Pacote:** br.com.insidesistemas.eugestor.equipes (v3 / versionCode 28 | targetSdk 35)
- **Categoria:** Gestao de OS por Equipes / Vistoria com Editor de Imagem / Roteirizacao Externa
- **Stack Original:** Cordova + OutSystems + Firebase (Firestore, Functions, Auth, FCM) + LaunchNavigator
- **Endpoints & Falhas:** eugestor---osmobile.appspot.com | Chave GOOGLE_API_KEY exposta no AndroidManifest.xml
- **Decisao Clean-Room:**
  - **DROP:** OutSystems, Cordova, Firebase, AdServices/GTM, Google Maps API Key paga.
  - **CLEAN-ROOM (Kotlin Nativo):** Navegação GPS zero-cost via Intent nativo (geo:/Waze/Maps), editor de marcação em fotos de vistoria (Canvas) e compartilhamento via ShareSheet/FileProvider.

---
## [04] 2026-12-02_APK-04_EuGestor_v2.md

# DOSSIE TECNICO BGD - APK #04: EuGestor Gestão de OS.apk (3.35 MB)
- **Data:** 2026-12-02
- **Pacote:** br.com.insidesistemas.eugestor.gestaoos (v2.0.2 | targetSdk 36)
- **Categoria:** Gestao de OS (Geracao 2 - Flutter) / Roteirizacao Multi-App Zero-Cost
- **Stack Original:** Flutter (Split APK) + Google Pairip License Check + Firebase Storage (eugestor---osmobile.firebasestorage.app)
- **Decisao Clean-Room:**
  - **DROP:** Flutter engine, Split APKs, Google Pairip DRM, Firebase lock-in.
  - **KEEP / CLEAN-ROOM (Kotlin Nativo):** Padrao de `<queries>` multi-navegador (Maps/Waze/OsmAnd) via Intent zero-cost e captura de texto via ACTION_PROCESS_TEXT.

---
## [05] 2026-12-02_APK-05_FieldControl_v1.md

# DOSSIE TECNICO BGD - APK #05: Field Control (1).apk (66.67 MB)
- **Data:** 2026-12-02
- **Pacote:** com.fieldcontrol.orc (v16.36.17 | targetSdk 36)
- **Categoria:** FSM Completo (Geofencing, Scanner Barcode/QR, Offline SQLCipher, Compressao de Video, Biometria)
- **Stack Original:** Ionic/Capacitor + TransistorSoft Geolocation + SQLCipher + ML Kit Barcode + LiTr Video + Sentry + OpenID AppAuth
- **Endpoints & Licencas:** https://fieldcontrolapp.firebaseio.com | fieldcontrolapp.firebasestorage.app | Licenca JWT TransistorSoft hardcoded
- **Decisao Clean-Room:**
  - **DROP:** Capacitor, TransistorSoft SDK pago, Sentry, Firebase lock-in.
  - **CLEAN-ROOM (Kotlin Nativo):** GeofencingClient + ActivityRecognitionClient (gratuitos), CameraX + ML Kit Barcode + Lanterna, Room + Keystore/SQLCipher, Media3 Transformer (compressao de video) e BiometricPrompt.

---
## [06] 2026-12-02_APK-06_FieldControl_v2_DROP.md

# DOSSIE TECNICO BGD - APK #06: Field Control.apk (36.56 MB)
- **Data:** 2026-12-02
- **Pacote:** com.fieldcontrol.gothmog (v10.9.0 | targetSdk 36)
- **Categoria:** FSM (Geracao Anterior - Superssedido pelo APK #05)
- **Stack Original:** Ionic/Capacitor + ML Kit Barcode + IONCAMR + OpenID AppAuth + Firebase
- **Decisao Clean-Room:**
  - **DROP TOTAL:** Versao anterior do Field Control (#05 com.fieldcontrol.orc). Todas as capacidades uteis ja foram absorvidas no Dossie #05.

---
## [07] 2026-12-02_APK-07_Mobills.md

# DOSSIE TECNICO BGD - APK #07: Mobills Controle Financeiro (1).apk (35 MB)
- **Data:** 2026-12-02
- **Pacote:** br.com.gerenciadorfinanceiro.controller (v6.42.2 | targetSdk 36)
- **Categoria:** Gestao Financeira / Conciliacao via Notificacao Bancaria / Comprovantes
- **Stack Original:** Android Nativo (Java/Kotlin + Room) + Pairip DRM + AdMob + Salesforce Marketing Cloud + NotificationListenerService
- **Decisao Clean-Room:**
  - **DROP:** Pairip DRM, Split APKs, AdMob, Salesforce MC, Facebook SDK, deteccao de root, Firebase Analytics.
  - **CLEAN-ROOM (Kotlin Nativo):** NotificationListenerService para captura automatica de Pix/cartoes de bancos BR, Share Sheet (ACTION_SEND) para anexar comprovantes em OS, modelagem Room + Supabase (contas, receitas, despesas, recorrencias, PDF/CSV) e Widget Jetpack Glance.

---
## [08] 2026-12-02_APK-08_ServiceGestaoFrota.md

# DOSSIE TECNICO BGD - APK #08: Service Gestão de Frota.apk
- **Data:** 2026-12-02
- **Pacote:** br.com.inside.gestaofrota (v1.0.9 | targetSdk 36)
- **Categoria:** Gestao de Frota / Odometro GPS / Checklist Veicular (Inside Sistemas)
- **Stack Original:** Flutter + Pairip DRM + Baseflow Geolocator + OneSignal + Firebase (service-gestao-de-frota.firebasestorage.app)
- **Decisao Clean-Room:**
  - **DROP:** Flutter engine, Pairip DRM, Split APKs, OneSignal, Firebase Analytics/Crashlytics.
  - **CLEAN-ROOM (Kotlin Nativo):** Modulo de Frota acoplado ao ForegroundService de GPS (calculo de km rodado por OS, foto de hodometro/avarias, checklist de veiculo e visualizador nativo de PDFs via FileProvider).

---
## [09] 2026-12-02_APK-09_ServiceGestaoOS.md

# DOSSIE TECNICO BGD - APK #09: Service Gestão de OS (1).apk
- **Data:** 2026-12-02
- **Pacote:** br.com.inside.osmobile (v2.3.10 | versionCode 98 | targetSdk 36)
- **Categoria:** Ordem de Servico em Campo / Ditado por Voz / Check-in GPS (Inside Sistemas)
- **Stack Original:** Flutter + CameraX + SpeechRecognizer + Geolocator + Biometric + Firebase (service-os-mobile-8ec8c.firebasestorage.app)
- **Decisao Clean-Room:**
  - **DROP:** Flutter runtime, OneSignal, Firebase Analytics/Crashlytics, AD_ID/AdServices.
  - **CLEAN-ROOM (Kotlin Nativo):** Ditado de laudo tecnico por voz (SpeechRecognizer), botao de rota direta (geo: Intent para Maps/Waze), BiometricPrompt para assinatura/acesso e CameraX com carimbo de data/GPS nas fotos de evidencia da OS.

---
## [10] 2026-12-02_APK-10_ServiceGestaoVendas.md

# DOSSIE TECNICO BGD - APK #10: Service Gestão de Vendas (1).apk
- **Data:** 2026-12-02
- **Pacote:** br.com.inside.gestaovendas (v1.1.6 | versionCode 23 | targetSdk 36)
- **Categoria:** Forca de Vendas / Orcamentos PDF / Check-in Comercial (Inside Sistemas)
- **Stack Original:** Flutter + Pairip DRM + SharePlus + OpenFile + SpeechRecognizer + Geolocator + OneSignal
- **Decisao Clean-Room:**
  - **DROP:** Flutter runtime, Pairip DRM, Split APKs, OneSignal.
  - **CLEAN-ROOM (Kotlin Nativo):** Geracao nativa de Orcamento/Pedido em PDF (PdfDocument) com compartilhamento direto via FileProvider/WhatsApp, atalhos de contato rapido (ACTION_DIAL / wa.me) e reaproveitamento dos motores nativos de voz e GPS.

---
## [11] 2026-12-02_APK-11_ServiceOSMobile.md

# DOSSIE TECNICO BGD - APK #11: Service OS Mobile.apk
- **Data:** 2026-12-02
- **Pacote:** air.com.inside.mobos (v3.01.98 | versionCode 1003277 | targetSdk 35)
- **Categoria:** Ordem de Servico em Campo Legado (Inside Sistemas - Cordova/AIR)
- **Stack Original:** Cordova + Firebase (authentic-arch-154416) + bgloc SyncAdapter + OneSignal + GTM
- **Riscos:** Chave Google Maps API hardcoded no AndroidManifest.xml.
- **Decisao Clean-Room:**
  - **DROP:** Stack Cordova/AIR, GTM, OneSignal, Firebase legado, chaves hardcoded.
  - **CLEAN-ROOM (Kotlin Nativo):** PickMultipleVisualMedia (Photo Picker nativo sem permissao de storage) para multiplas fotos na OS, fila offline Room + WorkManager e alertas de SLA.

---
## [12] 2026-12-02_APK-12_ServiceOsSupervisor.md

# DOSSIE TECNICO BGD - APK #12: Service Os Supervisor.apk
- **Data:** 2026-12-02
- **Pacote:** air.com.inside.mobossuper (v2.01.35 | versionCode 1000072 | targetSdk 35)
- **Categoria:** Supervisao de Equipe e OS em Campo (Inside Sistemas - Cordova/AIR)
- **Stack Original:** Cordova + Firebase (service-os-supervisor) + Smartlook + Biometric + bgloc + OneSignal
- **Riscos:** Chaves Google Maps API hardcoded no manifesto; gravacao de sessao/video e logs via Smartlook.
- **Decisao Clean-Room:**
  - **DROP:** Smartlook, Firebase legado, GTM, OneSignal, chaves hardcoded.
  - **KEEP / CLEAN-ROOM (Kotlin Nativo):** BiometricPrompt nativo para aprovacao/acesso do supervisor e visao unificada por perfil no Supabase.

---
## [13] 2026-12-02_APK-13_ServiceProspectMobile.md

# DOSSIE TECNICO BGD - APK #13: Service Prospect Mobile.apk
- **Data:** 2026-12-02
- **Pacote:** air.com.inside.mobvendas (v3.06.70 | versionCode 20030888 | targetSdk 35)
- **Categoria:** Prospeccao Comercial e Vendas em Campo (Inside Sistemas - Cordova/AIR)
- **Stack Original:** Cordova + bgloc SyncService + emailcomposer + fileopener2 + Fingerprint + OneSignal
- **Riscos:** Chave Google Maps API hardcoded no manifesto; conjunto amplo de permissoes (CALL_PHONE, RECORD_AUDIO, RECORD_VIDEO, GET_ACCOUNTS, FOREGROUND_SERVICE_LOCATION).
- **Decisao Clean-Room:**
  - **DROP:** Cordova/AIR, OneSignal, org.apache.http.legacy, chaves hardcoded.
  - **CLEAN-ROOM (Kotlin Nativo):** Discagem via ACTION_DIAL, registro multimidia de visitas e fila offline Room + WorkManager integrada ao Supabase/FastAPI.
