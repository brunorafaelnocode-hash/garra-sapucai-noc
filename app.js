function nowISO() { return new Date().toISOString(); }
/* GARRA Sapucaí NOC v2.0 - aplicação principal (ES6+, sem build) */
(() => {
  'use strict';

  // ---------- CONSTANTES ----------
  const STORAGE_KEY = 'garra_sapucai_noc_v2';
  const STATUS = {
    STAGING:   { id: 'STAGING',   label: 'Staging / Bancada',     color: '#94a3b8', cls: 'status-STAGING' },
    INSTALADA: { id: 'INSTALADA', label: 'Instalada em Campo',    color: '#38bdf8', cls: 'status-INSTALADA' },
    ONLINE:    { id: 'ONLINE',    label: 'Online / Validada VMS', color: '#22c55e', cls: 'status-ONLINE' },
    FALHA:     { id: 'FALHA',     label: 'Falha / Alerta',        color: '#ef4444', cls: 'status-FALHA' },
    RECOLHIDA: { id: 'RECOLHIDA', label: 'Recolhida (Desmob.)',   color: '#a78bfa', cls: 'status-RECOLHIDA' },
  };
  const STATUS_ORDER = ['STAGING', 'INSTALADA', 'ONLINE', 'FALHA', 'RECOLHIDA'];
  const CATEGORIAS = {
    IP_POE:      { id: 'IP_POE',      label: 'IP PoE',      detail: 'Switch Gerenciável + porta + VLAN' },
    IP_FIBRA:    { id: 'IP_FIBRA',    label: 'IP Fibra',    detail: 'Conversor de mídia / SFP + caixa hermética' },
    DVR_MULTIHD: { id: 'DVR_MULTIHD', label: 'DVR Multi-HD',detail: 'Coaxial/Balun + NVR/DVR + Canal' },
  };
  const STAGING_ITEMS = [
    { key: 'firmware', label: 'Firmware atualizado' },
    { key: 'senha',    label: 'Senha padrão alterada' },
    { key: 'codec',    label: 'Codec H.265 / H.265+ configurado' },
    { key: 'etiqueta', label: 'Etiqueta física ID+IP+Setor+Canal colada' },
  ];
  const BANDWIDTH_TABLE = { // Mbps por câmera, referência típica
    h264: { '1080p': 4, '4MP': 6, '4K': 16 },
    h265: { '1080p': 2, '4MP': 3, '4K': 8 },
  };

  // ---------- ESTADO ----------
  let state = loadState();
  let currentView = 'dashboard';
  let editingId = null;
  let pipelineFilter = '';

  // ---------- UTILITÁRIOS ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = (s) => String(s ?? '').trim();
  const normLower = (s) => norm(s).toLowerCase();
  const normMac = (s) => norm(s).toUpperCase().replace(/[^A-F0-9]/g, '');
  const normIp = (s) => norm(s);
  const isValidIp = (ip) => /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(ip);
  const isValidMac = (mac) => /^([0-9A-F]{2}[:\-]?){5}[0-9A-F]{2}$/i.test(norm(mac));
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleString('pt-BR'); } catch { return iso || '-'; } };
  const downloadBlob = (content, filename, type) => {
    const blob = new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  };
  function toast(msg, type = 'info') {
    const el = $('#toast');
    el.textContent = msg;
    el.className = 'garra-toast garra-toast-' + type;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 3200);
  }
  function debounce(fn, ms = 180) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

  // ---------- PERSISTÊNCIA ----------
  function defaultState() { return { version: 2, updatedAt: nowISO(), pontos: [] }; }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.pontos)) return defaultState();
      return { version: 2, updatedAt: parsed.updatedAt || nowISO(), pontos: parsed.pontos.map(normalizePonto) };
    } catch (e) { console.error('Erro ao carregar estado', e); return defaultState(); }
  }
  function saveState() {
    try {
      state.updatedAt = nowISO();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const ind = $('#saveIndicator');
      if (ind) { ind.textContent = 'Salvo ' + new Date().toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'}); ind.classList.remove('hidden'); }
    } catch (e) { console.error('Erro ao salvar', e); toast('Erro ao salvar no LocalStorage. Verifique espaço do navegador.', 'err'); }
  }
  function normalizePonto(p) {
    const d = defaultPonto();
    const out = { ...d, ...p };
    out.staging = { ...d.staging, ...(p.staging || {}) };
    out.recolhimento = { ...d.recolhimento, ...(p.recolhimento || {}) };
    out.status = STATUS[out.status] ? out.status : 'STAGING';
    out.categoria = CATEGORIAS[out.categoria] ? out.categoria : 'IP_POE';
    out.id = norm(out.id) || uid();
    out.updatedAt = out.updatedAt || nowISO();
    out.createdAt = out.createdAt || nowISO();
    return out;
  }
  function defaultPonto() {
    return {
      id: uid(), pointId: '', nome: '', setor: '', categoria: 'IP_POE', status: 'STAGING',
      ip: '', subnet: '', mac: '', serial: '', responsavel: '', obs: '',
      switchId: '', portaSwitch: '', vlan: '', poeW: '',
      conversorSfp: '', caixaHermetica: '', fibraPar: '', switchFibra: '',
      nvrDvr: '', canal: '', tipoCabo: '', comprimentoM: '',
      staging: { firmware: false, senha: false, codec: false, etiqueta: false },
      recolhimento: { conferido: false, data: null, responsavel: '' },
      createdAt: nowISO(), updatedAt: nowISO()
    };
  }

  // ---------- VALIDAÇÃO / ANTI-COLISÃO ----------
  function validatePonto(data, ignoreId = null) {
    const errors = [];
    const req = (v, label) => { if (!norm(v)) errors.push(`${label} é obrigatório.`); };
    req(data.pointId, 'ID do Ponto');
    req(data.nome, 'Nome/Descrição');
    req(data.setor, 'Setor/Local');
    req(data.serial, 'Número de Série');
    if (!CATEGORIAS[data.categoria]) errors.push('Categoria inválida.');
    if (!STATUS[data.status]) errors.push('Status inválido.');

    const ip = norm(data.ip);
    const subnet = norm(data.subnet);
    const mac = norm(data.mac);
    if (ip && !isValidIp(ip)) errors.push('Endereço IP inválido (formato IPv4).');
    if (mac && !isValidMac(mac)) errors.push('Endereço MAC inválido (ex.: AA:BB:CC:DD:EE:FF).');

    const others = state.pontos.filter(p => p.id !== ignoreId);
    const samePointId = others.find(p => normLower(p.pointId) === normLower(data.pointId));
    if (samePointId) errors.push(`ID do Ponto duplicado: já usado em "${samePointId.nome}" (${samePointId.pointId}).`);

    const serialN = normLower(data.serial);
    const sameSerial = others.find(p => normLower(p.serial) === serialN);
    if (sameSerial) errors.push(`Número de Série duplicado: ${data.serial} já usado no ponto ${sameSerial.pointId}.`);

    if (ip) {
      const sameIp = others.find(p => normIp(p.ip) === ip && normLower(p.subnet || '') === normLower(subnet || ''));
      if (sameIp) errors.push(`Endereço IP duplicado na mesma subnet: ${ip} (${subnet || 'sem subnet'}) já usado no ponto ${sameIp.pointId}.`);
    }
    if (mac) {
      const macN = normMac(mac);
      const sameMac = others.find(p => normMac(p.mac) === macN);
      if (sameMac) errors.push(`Endereço MAC duplicado: ${data.mac} já usado no ponto ${sameMac.pointId}.`);
    }

    if (data.categoria === 'DVR_MULTIHD') {
      const dvr = normLower(data.nvrDvr);
      const canal = normLower(data.canal);
      if (dvr && canal) {
        const sameCanal = others.find(p => p.categoria === 'DVR_MULTIHD' && normLower(p.nvrDvr) === dvr && normLower(p.canal) === canal);
        if (sameCanal) errors.push(`Canal duplicado no mesmo NVR/DVR: ${data.nvrDvr} canal ${data.canal} já usado no ponto ${sameCanal.pointId}.`);
      }
    }

    return errors;
  }

  // ---------- CRUD ----------
  function upsertPonto(data, ignoreId = null) {
    const errors = validatePonto(data, ignoreId);
    if (errors.length) return { ok: false, errors };
    const existingIdx = state.pontos.findIndex(p => p.id === ignoreId);
    const record = normalizePonto({ ...defaultPonto(), ...data, id: ignoreId || uid(), updatedAt: nowISO(), createdAt: existingIdx >= 0 ? state.pontos[existingIdx].createdAt : nowISO() });
    if (existingIdx >= 0) state.pontos[existingIdx] = record;
    else state.pontos.push(record);
    saveState();
    renderAll();
    return { ok: true, record };
  }
  function deletePonto(id) {
    const idx = state.pontos.findIndex(p => p.id === id);
    if (idx < 0) return;
    state.pontos.splice(idx, 1);
    saveState();
    renderAll();
  }
  function setStatus(id, status) {
    const p = state.pontos.find(x => x.id === id);
    if (!p || !STATUS[status]) return;
    p.status = status;
    p.updatedAt = nowISO();
    if (status === 'RECOLHIDA') { p.recolhimento.conferido = true; p.recolhimento.data = p.recolhimento.data || new Date().toISOString().slice(0,10); }
    if (status !== 'RECOLHIDA') { p.recolhimento.conferido = false; }
    saveState();
    renderAll();
  }
  function toggleStaging(id, key) {
    const p = state.pontos.find(x => x.id === id);
    if (!p || !(key in p.staging)) return;
    p.staging[key] = !p.staging[key];
    p.updatedAt = nowISO();
    saveState();
    renderAll();
  }
  function stagingComplete(p) { return STAGING_ITEMS.every(i => p.staging[i.key]); }

  // ---------- NAVEGAÇÃO ----------
  function switchView(view) {
    currentView = view;
    $$('.view').forEach(v => v.classList.add('hidden'));
    const el = document.getElementById('view-' + view);
    if (el) el.classList.remove('hidden');
    $$('.nav-btn').forEach(b => b.classList.toggle('nav-active', b.dataset.view === view));
    const sb = $('#sidebar');
    if (sb) {
      if (window.innerWidth < 1024) sb.classList.add('hidden');
      else sb.classList.remove('hidden');
    }
    $('#btnMenu').setAttribute('aria-expanded', 'false');
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- RENDER: DASHBOARD ----------
  function renderDashboard() {
    const pts = state.pontos;
    const total = pts.length;
    const byStatus = Object.fromEntries(STATUS_ORDER.map(s => [s, pts.filter(p => p.status === s).length]));
    const byCat = Object.fromEntries(Object.keys(CATEGORIAS).map(c => [c, pts.filter(p => p.categoria === c).length]));
    const stagingOk = pts.filter(stagingComplete).length;
    const pct = (n) => total ? Math.round((n / total) * 100) : 0;

    const kpis = [
      { label: 'Total de pontos', value: total, sub: 'meta 300 câmeras', color: '#f8fafc' },
      { label: 'Online / Validadas', value: byStatus.ONLINE, sub: pct(byStatus.ONLINE) + '%', color: '#34d399' },
      { label: 'Em campo / staging', value: byStatus.STAGING + byStatus.INSTALADA, sub: 'pendentes de validação', color: '#38bdf8' },
      { label: 'Falhas / Alertas', value: byStatus.FALHA, sub: 'ação imediata', color: byStatus.FALHA ? '#f87171' : '#f8fafc' },
      { label: 'Recolhidas', value: byStatus.RECOLHIDA, sub: 'desmobilização', color: '#a78bfa' },
      { label: 'Staging completo', value: stagingOk, sub: pct(stagingOk) + '% liberáveis', color: '#fbbf24' },
      { label: 'IP PoE', value: byCat.IP_POE, sub: 'switch/VLAN', color: '#7dd3fc' },
      { label: 'IP Fibra / DVR', value: byCat.IP_FIBRA + byCat.DVR_MULTIHD, sub: `${byCat.IP_FIBRA} fibra / ${byCat.DVR_MULTIHD} DVR`, color: '#f8fafc' },
    ];
    $('#kpiGrid').innerHTML = kpis.map(k => `<div class="garra-kpi"><div class="garra-kpi-value" style="color:${k.color}">${k.value}</div><div class="garra-kpi-label">${esc(k.label)}</div><div class="garra-kpi-sub">${esc(k.sub)}</div></div>`).join('');

    $('#statusBars').innerHTML = STATUS_ORDER.map(s => {
      const n = byStatus[s]; const w = pct(n);
      return `<div class="garra-bar-row">
        <div style="color:var(--text-muted);font-weight:600;">${esc(STATUS[s].label)}</div>
        <div class="garra-bar-track"><div class="garra-bar-fill" style="width:${w}%;background:${STATUS[s].color}"></div></div>
        <div style="color:var(--text-muted);text-align:right;font-weight:600;">${n} (${w}%)</div>
      </div>`;
    }).join('');

    $('#categoryBars').innerHTML = Object.values(CATEGORIAS).map(c => {
      const n = byCat[c.id]; const w = pct(n);
      const col = c.id === 'IP_POE' ? '#38bdf8' : c.id === 'IP_FIBRA' ? '#34d399' : '#f59e0b';
      return `<div class="garra-bar-row">
        <div style="color:var(--text-muted);font-weight:600;">${esc(c.label)}</div>
        <div class="garra-bar-track"><div class="garra-bar-fill" style="width:${w}%;background:${col}"></div></div>
        <div style="color:var(--text-muted);text-align:right;font-weight:600;">${n} (${w}%)</div>
        <div style="grid-column:1/-1;color:var(--text-muted);font-size:11px;">${esc(c.detail)}</div>
      </div>`;
    }).join('');

    const alerts = [];
    pts.filter(p => p.status === 'FALHA').forEach(p => alerts.push({ type: 'err', msg: `Falha: ${p.pointId} - ${p.nome} (${p.setor})${p.obs ? ' — ' + p.obs : ''}` }));
    pts.filter(p => p.status !== 'RECOLHIDA' && !stagingComplete(p)).forEach(p => {
      const missing = STAGING_ITEMS.filter(i => !p.staging[i.key]).map(i => i.label);
      if (missing.length) alerts.push({ type: 'warn', msg: `Staging incompleto: ${p.pointId} — faltam: ${missing.join(', ')}` });
    });
    const dupIps = findDuplicateIps(pts);
    dupIps.forEach(d => alerts.push({ type: 'err', msg: `IP duplicado na mesma subnet: ${d}` }));
    if (!alerts.length) alerts.push({ type: 'ok', msg: 'Nenhum alerta crítico no momento.' });
    $('#alertsList').innerHTML = alerts.slice(0, 30).map(a => {
      const dot = a.type === 'err' ? '#f87171' : a.type === 'warn' ? '#fbbf24' : '#34d399';
      return `<div class="garra-alert garra-alert-${a.type}"><span style="margin-top:2px;width:8px;height:8px;border-radius:999px;flex-shrink:0;background:${dot}"></span><span>${esc(a.msg)}</span></div>`;
    }).join('');
    $('#dashUpdated').textContent = 'Atualizado: ' + fmtDate(state.updatedAt);
  }

  function findDuplicateIps(pts) {
    const map = new Map();
    pts.forEach(p => { const ip = normIp(p.ip); if (!ip) return; const key = ip + '|' + normLower(p.subnet || ''); if (!map.has(key)) map.set(key, []); map.get(key).push(p.pointId); });
    return Array.from(map.entries()).filter(([, v]) => v.length > 1).map(([k, v]) => `${k.split('|')[0]} (${k.split('|')[1] || 'sem subnet'}) → ${v.join(', ')}`);
  }

  // ---------- RENDER: PONTOS ----------
  function getFilteredPontos() {
    const q = normLower($('#fBusca')?.value);
    const st = $('#fStatus')?.value || '';
    const cat = $('#fCategoria')?.value || '';
    const setor = normLower($('#fSetor')?.value);
    return state.pontos.filter(p => {
      if (st && p.status !== st) return false;
      if (cat && p.categoria !== cat) return false;
      if (setor && !normLower(p.setor).includes(setor)) return false;
      if (q) {
        const hay = [p.pointId, p.nome, p.setor, p.ip, p.mac, p.serial, p.nvrDvr, p.switchId, p.conversorSfp, p.responsavel, p.obs].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (a.pointId || '').localeCompare(b.pointId || '', 'pt-BR', { numeric: true }));
  }

  function renderPontos() {
    const list = getFilteredPontos();
    $('#pontosCount').textContent = `${list.length} de ${state.pontos.length} ponto(s)`;
    if (!list.length) {
      $('#pontosList').innerHTML = `<div class="garra-empty">Nenhum ponto encontrado. Ajuste os filtros ou clique em <strong>+ Novo ponto</strong>.</div>`;
      return;
    }
    $('#pontosList').innerHTML = list.map(p => pointCard(p)).join('');
  }

  function pointCard(p) {
    const st = STATUS[p.status];
    const cat = CATEGORIAS[p.categoria];
    const stg = stagingComplete(p);
    const meta = [];
    if (p.ip) meta.push(`IP ${esc(p.ip)}`);
    if (p.mac) meta.push(`MAC ${esc(p.mac)}`);
    if (p.serial) meta.push(`SN ${esc(p.serial)}`);
    if (p.categoria === 'IP_POE') { if (p.switchId) meta.push(`SW ${esc(p.switchId)} ${esc(p.portaSwitch)}`); if (p.vlan) meta.push(`VLAN ${esc(p.vlan)}`); }
    if (p.categoria === 'IP_FIBRA') { if (p.conversorSfp) meta.push(esc(p.conversorSfp)); if (p.caixaHermetica) meta.push(esc(p.caixaHermetica)); }
    if (p.categoria === 'DVR_MULTIHD') { if (p.nvrDvr) meta.push(`${esc(p.nvrDvr)} CH ${esc(p.canal)}`); }
    return `<article class="card" style="padding:14px;">
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div style="min-width:0;flex:1;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px;">
            <span style="font-family:'Courier New',monospace;font-size:12px;color:var(--accent);">${esc(p.pointId)}</span>
            <span class="badge ${st.cls}">${esc(st.label)}</span>
            <span class="badge" style="background:rgba(56,189,248,0.12);color:#7dd3fc;border-color:rgba(56,189,248,0.4);">${esc(cat.label)}</span>
            ${!stg ? '<span class="badge" style="background:rgba(251,191,36,0.12);color:#fcd34d;border-color:rgba(251,191,36,0.4);">Staging incompleto</span>' : ''}
          </div>
          <div style="font-weight:700;font-size:14px;">${esc(p.nome)}</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${esc(p.setor)}${p.responsavel ? ' · ' + esc(p.responsavel) : ''}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:8px;display:flex;flex-wrap:wrap;gap:4px 12px;">${meta.map(m => `<span>${m}</span>`).join('')}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:flex-start;">
          <button class="garra-chip" data-edit="${esc(p.id)}">Editar</button>
          <button class="garra-chip" data-status-next="${esc(p.id)}">Status</button>
        </div>
      </div>
    </article>`;
  }

  // ---------- RENDER: PIPELINE ----------
  function renderPipeline() {
    const counts = Object.fromEntries(STATUS_ORDER.map(s => [s, 0]));
    state.pontos.forEach(p => counts[p.status]++);
    $('#pipelineFilters').innerHTML = `<button class="garra-chip ${pipelineFilter === '' ? 'garra-chip-on' : ''}" data-pf="">Todos (${state.pontos.length})</button>` +
      STATUS_ORDER.map(s => `<button class="garra-chip ${pipelineFilter === s ? 'garra-chip-on' : ''}" data-pf="${s}">${esc(STATUS[s].label.replace(' (Desmob.)', ''))} (${counts[s]})</button>`).join('');

    const list = state.pontos
      .filter(p => !pipelineFilter || p.status === pipelineFilter)
      .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || (a.pointId || '').localeCompare(b.pointId || '', 'pt-BR', { numeric: true }));

    if (!list.length) { $('#pipelineList').innerHTML = `<div class="garra-empty">Nenhum ponto neste filtro.</div>`; return; }
    $('#pipelineList').innerHTML = list.map(p => {
      const st = STATUS[p.status];
      return `<div class="card" style="padding:14px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center;">
        <div style="min-width:0;flex:1;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;"><span style="font-family:'Courier New',monospace;font-size:12px;color:var(--accent);">${esc(p.pointId)}</span><span style="font-weight:700;font-size:14px;">${esc(p.nome)}</span></div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${esc(p.setor)} · ${esc(CATEGORIAS[p.categoria].label)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${STATUS_ORDER.map(s => `<button data-set-status="${esc(p.id)}" data-status="${s}" class="garra-chip garra-chip-sm ${p.status === s ? 'garra-chip-on' : ''}">${esc(STATUS[s].label.replace(' (Desmob.)', ''))}</button>`).join('')}
        </div>
      </div>`;
    }).join('');
  }

  // ---------- RENDER: STAGING ----------
  function renderStaging() {
    const pts = state.pontos.slice().sort((a, b) => (a.pointId || '').localeCompare(b.pointId || '', 'pt-BR', { numeric: true }));
    const complete = pts.filter(stagingComplete).length;
    const pending = pts.length - complete;
    $('#stagingSummary').innerHTML = [
      { l: 'Total', v: pts.length, c: '#f8fafc' },
      { l: 'Completos', v: complete, c: '#34d399' },
      { l: 'Pendentes', v: pending, c: '#fbbf24' },
      { l: 'Liberados p/ campo', v: pts.filter(p => stagingComplete(p) && p.status === 'STAGING').length, c: '#38bdf8' },
    ].map(k => `<div class="garra-kpi"><div class="garra-kpi-value" style="color:${k.c}">${k.v}</div><div class="garra-kpi-label">${k.l}</div></div>`).join('');

    if (!pts.length) { $('#stagingList').innerHTML = `<div class="garra-empty">Sem pontos cadastrados.</div>`; return; }
    $('#stagingList').innerHTML = pts.map(p => {
      const ok = stagingComplete(p);
      return `<div class="card" style="padding:14px;">
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start;">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;"><span style="font-family:'Courier New',monospace;font-size:12px;color:var(--accent);">${esc(p.pointId)}</span><span class="badge ${STATUS[p.status].cls}">${esc(STATUS[p.status].label)}</span>${ok ? '<span class="badge" style="background:rgba(34,197,94,0.12);color:#86efac;border-color:rgba(34,197,94,0.4);">Liberado</span>' : '<span class="badge" style="background:rgba(251,191,36,0.12);color:#fcd34d;border-color:rgba(251,191,36,0.4);">Pendente</span>'}</div>
            <div style="font-weight:700;font-size:14px;margin-top:6px;">${esc(p.nome)}</div>
            <div style="font-size:12px;color:var(--text-muted);">${esc(p.setor)}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-top:12px;">
          ${STAGING_ITEMS.map(item => {
            const checked = !!p.staging[item.key];
            return `<label class="garra-chk" style="padding:8px;border:1px solid ${checked ? 'rgba(34,197,94,0.4)' : 'var(--border-subtle)'};border-radius:9px;background:${checked ? 'rgba(34,197,94,0.06)' : 'var(--bg-surface)'}">
              <input type="checkbox" class="chk" data-staging="${esc(p.id)}" data-key="${item.key}" ${checked ? 'checked' : ''}>
              <span style="${checked ? '' : 'color:var(--text-muted)'}">${esc(item.label)}</span>
            </label>`;
          }).join('')}
        </div>
      </div>`;
    }).join('');
  }

  // ---------- RENDER: CALCULADORA ----------
  function calcBanda() {
    const n = Math.max(0, Number($('#calcCam').value) || 0);
    const codec = ($('#calcCodec').value || 'H.265').toLowerCase();
    const res = $('#calcRes').value;
    const fps = Math.max(1, Number($('#calcFps').value) || 15);
    const table = BANDWIDTH_TABLE[codec] || BANDWIDTH_TABLE.h265;
    const base = table[res] !== undefined ? table[res] : table['1080p'];
    const mbpsPerCam = base * (fps / 15);
    const total = n * mbpsPerCam;
    $('#calcBandaOut').innerHTML = `
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Por câmera</span><span style="font-weight:600;">${mbpsPerCam.toFixed(2)} Mbps</span></div>
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Total (${n} cams)</span><span style="font-weight:700;color:var(--accent);">${total.toFixed(2)} Mbps</span></div>
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Total</span><span style="font-weight:600;">${(total / 1000).toFixed(3)} Gbps</span></div>
      <div style="font-size:11px;color:var(--text-muted);padding-top:6px;">Estimativa baseada em bitrate típico ${esc(codec.toUpperCase())} ${esc(res)} @ ${fps}fps (cena média, VBR). Validar com fabricante.</div>`;
    const storageMbps = $('#calcStorageMbps');
    if (storageMbps && (!storageMbps.dataset.touched || storageMbps.value === '')) storageMbps.value = total.toFixed(2);
    calcStorage();
  }
  function calcStorage() {
    const mbps = Math.max(0, Number($('#calcStorageMbps').value) || 0);
    const days = Math.max(0, Number($('#calcDays').value) || 0);
    const hours = Math.min(24, Math.max(0, Number($('#calcHours').value) || 0));
    const margin = Math.max(0, Number($('#calcMargin').value) || 0);
    const MBps = mbps / 8;
    const totalMB = MBps * 3600 * hours * days;
    const tbBase = totalMB / (1024 * 1024);
    const tbMargin = tbBase * (1 + margin / 100);
    $('#calcStorageOut').innerHTML = `
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Base</span><span style="font-weight:600;">${tbBase.toFixed(2)} TB</span></div>
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Margem +${margin}%</span><span style="font-weight:600;">${(tbMargin - tbBase).toFixed(2)} TB</span></div>
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Total recomendado</span><span style="font-weight:700;color:#34d399;">${tbMargin.toFixed(2)} TB</span></div>
      <div style="font-size:11px;color:var(--text-muted);padding-top:6px;">Inclui margem técnica para RAID/sistema de arquivos. Não inclui overhead de VMS específico.</div>`;
  }
  function calcPoe() {
    const cams = Math.max(0, Number($('#calcPoeCam').value) || 0);
    const w = Math.max(0, Number($('#calcPoeW').value) || 0);
    const cap = Math.max(0, Number($('#calcPoeCap').value) || 0);
    const margin = Math.max(0, Number($('#calcPoeMargin').value) || 0);
    const needed = cams * w;
    const safeCap = cap * (1 - margin / 100);
    const ok = cap > 0 && needed <= safeCap;
    const pct = cap > 0 ? (needed / cap) * 100 : 0;
    const alert = cap <= 0 ? 'Informe a capacidade do switch.' : ok ? `Dentro da margem de segurança (${margin}%).` : `ALERTA: consumo excede a capacidade segura. Necessário ${Math.ceil(needed / (safeCap || 1))} switch(es) dessa capacidade ou reduzir carga.`;
    $('#calcPoeOut').innerHTML = `
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Consumo total</span><span style="font-weight:600;">${needed.toFixed(1)} W</span></div>
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Capacidade switch</span><span style="font-weight:600;">${cap.toFixed(1)} W</span></div>
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Capacidade segura (-${margin}%)</span><span style="font-weight:600;">${safeCap.toFixed(1)} W</span></div>
      <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-muted)">Uso</span><span style="font-weight:700;color:${ok ? '#34d399' : '#f87171'};">${pct.toFixed(1)}%</span></div>
      <div style="font-size:11px;color:${ok ? '#34d399' : '#f87171'};padding-top:6px;">${esc(alert)}</div>`;
  }
  function renderCalculadora() { calcBanda(); calcPoe(); }

  // ---------- RENDER: DESMOBILIZAÇÃO ----------
  function renderDesmobilizacao() {
    const pts = state.pontos;
    const recolhidas = pts.filter(p => p.status === 'RECOLHIDA' || p.recolhimento.conferido).length;
    const pendentes = pts.length - recolhidas;
    $('#demoSummary').innerHTML = [
      { l: 'Total patrimônio', v: pts.length, c: '#f8fafc' },
      { l: 'Recolhidos', v: recolhidas, c: '#a78bfa' },
      { l: 'Pendentes', v: pendentes, c: pendentes ? '#fbbf24' : '#34d399' },
      { l: 'Perda zero', v: pendentes === 0 && pts.length > 0 ? 'OK' : '—', c: pendentes === 0 && pts.length > 0 ? '#34d399' : '#94a3b8' },
    ].map(k => `<div class="garra-kpi"><div class="garra-kpi-value" style="color:${k.c}">${k.v}</div><div class="garra-kpi-label">${k.l}</div></div>`).join('');

    const mode = $('#demoFilter').value;
    let list = pts.slice();
    if (mode === 'pendentes') list = list.filter(p => p.status !== 'RECOLHIDA' && !p.recolhimento.conferido);
    if (mode === 'recolhidas') list = list.filter(p => p.status === 'RECOLHIDA' || p.recolhimento.conferido);
    list.sort((a, b) => (a.setor || '').localeCompare(b.setor || '', 'pt-BR') || (a.pointId || '').localeCompare(b.pointId || '', 'pt-BR', { numeric: true }));

    if (!list.length) { $('#demoList').innerHTML = `<div class="garra-empty">Nenhum item neste filtro.</div>`; return; }
    $('#demoList').innerHTML = list.map(p => {
      const done = p.status === 'RECOLHIDA' || p.recolhimento.conferido;
      return `<div class="card" style="padding:14px;${done ? 'opacity:0.75;' : ''}">
        <label class="garra-chk">
          <input type="checkbox" class="chk" data-recolher="${esc(p.id)}" ${done ? 'checked' : ''}>
          <span>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;"><span style="font-family:'Courier New',monospace;font-size:12px;color:var(--accent);">${esc(p.pointId)}</span><span class="badge ${STATUS[p.status].cls}">${esc(STATUS[p.status].label)}</span></div>
            <div style="font-weight:700;font-size:14px;margin-top:6px;">${esc(p.nome)}</div>
            <div style="font-size:12px;color:var(--text-muted);">${esc(p.setor)} · SN ${esc(p.serial || '-')} ${p.ip ? '· IP ' + esc(p.ip) : ''}</div>
            ${done && p.recolhimento.data ? `<div style="font-size:11px;color:#c4b5fd;margin-top:6px;">Conferido em ${esc(p.recolhimento.data)} ${p.recolhimento.responsavel ? 'por ' + esc(p.recolhimento.responsavel) : ''}</div>` : ''}
          </span>
        </label>
      </div>`;
    }).join('');
  }

  // ---------- RENDER: DADOS ----------
  function renderDados() {
    const pts = state.pontos;
    const byStatus = Object.fromEntries(STATUS_ORDER.map(s => [s, pts.filter(p => p.status === s).length]));
    const bytes = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size;
    $('#dataStats').textContent = [
      `Pontos cadastrados: ${pts.length}`,
      `Atualizado em: ${fmtDate(state.updatedAt)}`,
      `Tamanho estimado no LocalStorage: ${(bytes / 1024).toFixed(1)} KB`,
      `Status: ${STATUS_ORDER.map(s => `${STATUS[s].label}=${byStatus[s]}`).join(' | ')}`,
      `Staging completo: ${pts.filter(stagingComplete).length}/${pts.length}`,
    ].join('\n');
  }

  // ---------- MODAL ----------
  function openModal(ponto = null) {
    editingId = ponto ? ponto.id : null;
    $('#modalTitle').textContent = ponto ? 'Editar ponto' : 'Novo ponto';
    $('#btnDelete').classList.toggle('hidden', !ponto);
    $('#formErrors').classList.add('hidden');
    $('#formErrors').innerHTML = '';

    const p = ponto || defaultPonto();
    $('#fId').value = p.id || '';
    $('#fPointId').value = p.pointId || '';
    $('#fNome').value = p.nome || '';
    $('#fPointSetor').value = p.setor || '';
    $('#fPointCategoria').value = p.categoria || 'IP_POE';
    $('#fPointStatus').value = p.status || 'STAGING';
    $('#fResponsavel').value = p.responsavel || '';
    $('#fIP').value = p.ip || '';
    $('#fSubnet').value = p.subnet || '';
    $('#fMAC').value = p.mac || '';
    $('#fSerial').value = p.serial || '';
    $('#fSwitch').value = p.switchId || '';
    $('#fPorta').value = p.portaSwitch || '';
    $('#fVlan').value = p.vlan || '';
    $('#fPoeW').value = p.poeW || '';
    $('#fConversor').value = p.conversorSfp || '';
    $('#fCaixa').value = p.caixaHermetica || '';
    $('#fFibra').value = p.fibraPar || '';
    $('#fSwitchFibra').value = p.switchFibra || '';
    $('#fDvr').value = p.nvrDvr || '';
    $('#fCanal').value = p.canal || '';
    $('#fCabo').value = p.tipoCabo || '';
    $('#fComp').value = p.comprimentoM || '';
    $('#fObs').value = p.obs || '';

    toggleCatFields();
    $('#modal').classList.remove('hidden');
    document.body.classList.add('modal-open');
    setTimeout(() => $('#fPointId').focus(), 50);
  }
  function closeModal() {
    $('#modal').classList.add('hidden');
    document.body.classList.remove('modal-open');
    editingId = null;
  }
  function toggleCatFields() {
    const cat = $('#fPointCategoria').value;
    $('#catIPPoE').classList.toggle('hidden', cat !== 'IP_POE');
    $('#catIPFibra').classList.toggle('hidden', cat !== 'IP_FIBRA');
    $('#catDVR').classList.toggle('hidden', cat !== 'DVR_MULTIHD');
  }
  function gatherForm() {
    const existing = editingId ? state.pontos.find(p => p.id === editingId) : null;
    return {
      id: editingId || uid(),
      pointId: norm($('#fPointId').value),
      nome: norm($('#fNome').value),
      setor: norm($('#fPointSetor').value),
      categoria: $('#fPointCategoria').value,
      status: $('#fPointStatus').value,
      responsavel: norm($('#fResponsavel').value),
      ip: norm($('#fIP').value),
      subnet: norm($('#fSubnet').value),
      mac: norm($('#fMAC').value).toUpperCase(),
      serial: norm($('#fSerial').value),
      switchId: norm($('#fSwitch').value),
      portaSwitch: norm($('#fPorta').value),
      vlan: norm($('#fVlan').value),
      poeW: norm($('#fPoeW').value),
      conversorSfp: norm($('#fConversor').value),
      caixaHermetica: norm($('#fCaixa').value),
      fibraPar: norm($('#fFibra').value),
      switchFibra: norm($('#fSwitchFibra').value),
      nvrDvr: norm($('#fDvr').value),
      canal: norm($('#fCanal').value),
      tipoCabo: norm($('#fCabo').value),
      comprimentoM: norm($('#fComp').value),
      obs: norm($('#fObs').value),
      staging: existing ? existing.staging : { firmware: false, senha: false, codec: false, etiqueta: false },
      recolhimento: existing ? existing.recolhimento : { conferido: false, data: null, responsavel: '' },
    };
  }

  // ---------- EXPORT / IMPORT ----------
  function exportJson() {
    const payload = { ...state, exportedAt: nowISO(), app: 'GARRA Sapucaí NOC v2.0' };
    downloadBlob(JSON.stringify(payload, null, 2), `garra-sapucai-backup-${new Date().toISOString().slice(0,10)}.json`, 'application/json');
    toast('Backup JSON exportado.', 'ok');
  }
  function exportCsv() {
    const cols = ['pointId','nome','setor','categoria','status','ip','subnet','mac','serial','responsavel','switchId','portaSwitch','vlan','poeW','conversorSfp','caixaHermetica','fibraPar','switchFibra','nvrDvr','canal','tipoCabo','comprimentoM','staging_firmware','staging_senha','staging_codec','staging_etiqueta','recolhimento_conferido','recolhimento_data','obs','updatedAt'];
    const header = cols.join(',');
    const lines = state.pontos.map(p => cols.map(c => {
      let v = '';
      if (c.startsWith('staging_')) v = p.staging[c.replace('staging_','')] ? 'SIM' : 'NAO';
      else if (c.startsWith('recolhimento_')) { const k = c.replace('recolhimento_',''); v = p.recolhimento[k]; if (typeof v === 'boolean') v = v ? 'SIM' : 'NAO'; }
      else v = p[c];
      const s = String(v ?? '');
      return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(','));
    downloadBlob('\uFEFF' + [header, ...lines].join('\n'), `garra-sapucai-pontos-${new Date().toISOString().slice(0,10)}.csv`, 'text/csv;charset=utf-8');
    toast('CSV exportado.', 'ok');
  }
  function importJsonFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const pontos = Array.isArray(parsed) ? parsed : parsed.pontos;
        if (!Array.isArray(pontos)) throw new Error('Formato inválido: esperado objeto com "pontos" ou array.');
        const normalized = pontos.map(normalizePonto);
        const errs = [];
        const seenPI = new Set(), seenSN = new Set(), seenIP = new Set(), seenMAC = new Set(), seenCanal = new Set();
        normalized.forEach(p => {
          const pi = normLower(p.pointId); if (pi) { if (seenPI.has(pi)) errs.push(`Backup: pointId duplicado ${p.pointId}`); seenPI.add(pi); }
          const sn = normLower(p.serial); if (sn) { if (seenSN.has(sn)) errs.push(`Backup: serial duplicado ${p.serial}`); seenSN.add(sn); }
          const ipk = normIp(p.ip) ? normIp(p.ip) + '|' + normLower(p.subnet) : ''; if (ipk) { if (seenIP.has(ipk)) errs.push(`Backup: IP duplicado ${p.ip}`); seenIP.add(ipk); }
          const mac = normMac(p.mac); if (mac) { if (seenMAC.has(mac)) errs.push(`Backup: MAC duplicado ${p.mac}`); seenMAC.add(mac); }
          if (p.categoria === 'DVR_MULTIHD') { const ck = normLower(p.nvrDvr) + '|' + normLower(p.canal); if (normLower(p.nvrDvr) && normLower(p.canal)) { if (seenCanal.has(ck)) errs.push(`Backup: canal duplicado ${p.nvrDvr}/${p.canal}`); seenCanal.add(ck); } }
        });
        if (errs.length) { toast('Importação bloqueada: ' + errs[0], 'err'); console.warn(errs); return; }
        if (!confirm(`Importar ${normalized.length} ponto(s)? Os dados atuais serão substituídos.`)) return;
        state = { version: 2, updatedAt: nowISO(), pontos: normalized };
        saveState(); renderAll(); toast('Backup JSON importado com sucesso.', 'ok');
      } catch (e) { console.error(e); toast('Falha ao importar JSON: ' + e.message, 'err'); }
    };
    reader.readAsText(file);
  }

  // ---------- EVENTOS ----------
  function bindEvents() {
    $('#btnMenu').addEventListener('click', () => {
      const sb = $('#sidebar');
      const open = sb.classList.toggle('hidden');
      const isOpen = !sb.classList.contains('hidden');
      $('#btnMenu').setAttribute('aria-expanded', String(isOpen));
    });
    const syncSidebar = () => { if (window.innerWidth >= 1024) $('#sidebar').classList.remove('hidden'); else $('#sidebar').classList.add('hidden'); };
    syncSidebar(); window.addEventListener('resize', debounce(syncSidebar, 100));

    $$('.nav-btn').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.view)));

    $('#btnNovoPonto').addEventListener('click', () => openModal(null));
    $('#modalClose').addEventListener('click', closeModal);
    $('#btnCancel').addEventListener('click', closeModal);
    $('#modalBackdrop').addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').classList.contains('hidden')) closeModal(); });

    $('#fPointCategoria').addEventListener('change', toggleCatFields);

    $('#pointForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = gatherForm();
      const result = upsertPonto(data, editingId);
      const box = $('#formErrors');
      if (!result.ok) {
        box.classList.remove('hidden');
        box.innerHTML = '<strong>Não foi possível salvar:</strong><ul class="garra-error-list">' + result.errors.map(err => `<li>${esc(err)}</li>`).join('') + '</ul>';
        box.scrollIntoView({ block: 'nearest' });
        return;
      }
      closeModal();
      toast(editingId ? 'Ponto atualizado.' : 'Ponto cadastrado.', 'ok');
    });

    $('#btnDelete').addEventListener('click', () => {
      if (!editingId) return;
      const p = state.pontos.find(x => x.id === editingId);
      if (!p) return;
      if (!confirm(`Excluir o ponto ${p.pointId} - ${p.nome}?`)) return;
      deletePonto(editingId);
      closeModal();
      toast('Ponto excluído.', 'ok');
    });

    const rerenderPontos = debounce(renderPontos, 120);
    ['fBusca', 'fSetor'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('input', rerenderPontos); });
    ['fStatus', 'fCategoria'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', renderPontos); });

    document.body.addEventListener('click', (e) => {
      const edit = e.target.closest('[data-edit]');
      if (edit) { const p = state.pontos.find(x => x.id === edit.dataset.edit); if (p) openModal(p); return; }
      const next = e.target.closest('[data-status-next]');
      if (next) {
        const p = state.pontos.find(x => x.id === next.dataset.statusNext); if (!p) return;
        const idx = STATUS_ORDER.indexOf(p.status); const ns = STATUS_ORDER[(idx + 1) % STATUS_ORDER.length];
        setStatus(p.id, ns); toast(`${p.pointId}: ${STATUS[ns].label}`, 'info'); return;
      }
      const pf = e.target.closest('[data-pf]');
      if (pf) { pipelineFilter = pf.dataset.pf || ''; renderPipeline(); return; }
      const ss = e.target.closest('[data-set-status]');
      if (ss) { setStatus(ss.dataset.setStatus, ss.dataset.status); return; }
    });

    document.body.addEventListener('change', (e) => {
      const stg = e.target.closest('[data-staging]');
      if (stg) { toggleStaging(stg.dataset.staging, stg.dataset.key); return; }
      const rec = e.target.closest('[data-recolher]');
      if (rec) {
        const p = state.pontos.find(x => x.id === rec.dataset.recolher); if (!p) return;
        if (e.target.checked) { p.status = 'RECOLHIDA'; p.recolhimento = { conferido: true, data: new Date().toISOString().slice(0,10), responsavel: p.responsavel || '' }; }
        else { p.recolhimento = { conferido: false, data: null, responsavel: '' }; if (p.status === 'RECOLHIDA') p.status = 'ONLINE'; }
        p.updatedAt = nowISO(); saveState(); renderAll();
        return;
      }
    });

    $('#demoFilter').addEventListener('change', renderDesmobilizacao);
    ['calcCam','calcCodec','calcRes','calcFps'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('input', calcBanda); });
    ['calcStorageMbps','calcDays','calcHours','calcMargin'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => { if (id === 'calcStorageMbps') el.dataset.touched = '1'; calcStorage(); });
    });
    ['calcPoeCam','calcPoeW','calcPoeCap','calcPoeMargin'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('input', calcPoe); });

    $('#btnExportJson').addEventListener('click', exportJson);
    $('#btnExportCsv').addEventListener('click', exportCsv);
    $('#importJson').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) importJsonFile(f); e.target.value = ''; });
    $('#btnLoadDemo').addEventListener('click', () => {
      if (state.pontos.length && !confirm('Substituir os dados atuais pelos dados de demonstração?')) return;
      const demo = (window.GARRA_DEMO_DATA || []).map(normalizePonto);
      state = { version: 2, updatedAt: nowISO(), pontos: demo };
      saveState(); renderAll(); toast(`${demo.length} pontos de demonstração carregados.`, 'ok');
    });
    $('#btnReset').addEventListener('click', () => {
      if (!confirm('Limpar TODOS os dados locais deste navegador? Esta ação não pode ser desfeita.')) return;
      state = defaultState(); saveState(); renderAll(); toast('Dados locais limpos.', 'ok');
    });
  }

  // ---------- FILTROS / RENDER GERAL ----------
  function populateFilters() {
    const selS = $('#fStatus');
    if (!selS) return;
    selS.innerHTML = '<option value="">Todos</option>' + STATUS_ORDER.map(s => `<option value="${s}">${esc(STATUS[s].label)}</option>`).join('');
    const selC = $('#fCategoria');
    if (selC) selC.innerHTML = '<option value="">Todas</option>' + Object.values(CATEGORIAS).map(c => `<option value="${c.id}">${esc(c.label)}</option>`).join('');
    const selPS = $('#fPointStatus');
    if (selPS) selPS.innerHTML = STATUS_ORDER.map(s => `<option value="${s}">${esc(STATUS[s].label)}</option>`).join('');
  }

  function renderAll() {
    renderDashboard();
    renderPontos();
    renderPipeline();
    renderStaging();
    renderCalculadora();
    renderDesmobilizacao();
    renderDados();
  }

  function init() {
    populateFilters();
    bindEvents();
    renderAll();
    console.log('GARRA Sapucaí NOC v2.0 pronto.', { pontos: state.pontos.length });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
