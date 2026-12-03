# GARRA Sapucaí NOC v2.0 — Operação Sapucaí (300 câmeras)

Painel web **mobile-first**, estático e sem custo de servidor para engenharia e logística de campo da implantação de 300 pontos CFTV na Marquês de Sapucaí. Instalação em **60 dias**; desmobilização em **15 dias** com conferência patrimonial e meta **perda zero**.

## Stack

- HTML5 semântico (`index.html` — arquivo original, mantido integralmente)
- Tailwind CSS via CDN + `styles.css`
- JavaScript Vanilla ES6+ (`app.js`) e base demo (`demo-data.js`)
- Persistência automática em `localStorage` (`garra_sapucai_noc_v2`)
- Deploy estático na Vercel (`vercel.json`: `{ "cleanUrls": true }`)

## Fluxo de staging em bancada (60 dias)

Cada equipamento passa obrigatoriamente pelo checklist antes da liberação para campo:

1. Firmware atualizado
2. Senha padrão alterada
3. Codec H.265 / H.265+ configurado
4. Etiqueta física com ID + IP + Setor + Canal colada

O painel bloqueia a liberação enquanto houver item pendente e mantém o pipeline de status em um toque: **Staging/Bancada → Instalada em Campo → Online/Validada em VMS → Falha/Alerta → Recolhida**. Alertas no dashboard indicam staging incompleto e inconsistências de planta.

## Prevenção de conflito de IP, serial e canal

A trava anti-colisão atua no cadastro, na edição e na importação de backup, bloqueando:

- **ID do ponto** duplicado
- **Número de série** duplicado
- **IP** duplicado na mesma subnet (exceto câmera coaxial DVR Multi-HD, que compartilha o IP do gravador)
- **MAC** duplicado
- **Canal exato** já ocupado no mesmo NVR/DVR

Formatos IPv4 e MAC são validados. Gravadores oficiais da planta: **NVR-01** (`10.20.0.11`), **NVR-02** (`10.20.0.12`) e **DVR-01** (`10.20.0.21`). O ponto `CAM-S12-021` gera alerta explícito por referenciar `NVR-03`, fora da planta.

## Suporte híbrido (matriz CFTV)

| Categoria | Infraestrutura rastreada |
| --- | --- |
| **IP PoE** | Switch gerenciável, porta, VLAN, consumo PoE (W) e orçamento do switch |
| **Fibra Óptica** | Conversor de mídia/SFP, caixa hermética, par de fibra e switch/OLT de acesso |
| **DVR Multi-HD** | Cabo coaxial/Balun, NVR/DVR, canal e comprimento de cabo |

Cadastro e edição cobrem ID, nome, setor, status, IP, subnet, MAC, serial, responsável e observações.

## Rastreabilidade de desmobilização (15 dias)

- Conferência patrimonial por item, com marcação **conferido/recolhido**, data e responsável
- Filtros por **pendentes**, **recolhidas** e **todos**
- Indicador de perda zero: só é considerado concluído quando todo o patrimônio foi conferido
- Status recolhida integrado ao pipeline e aos KPIs do dashboard

## Calculadora de engenharia

- **Banda agregada:** estimativa em Mbps por codec (H.264/H.265), resolução e FPS
- **Storage:** TB por período e horas de gravação, com **overhead de 15%** para RAID/sistema de arquivos
- **PoE budget:** Watts consumidos versus capacidade do switch, com alerta de margem de segurança

## Portabilidade de dados

- Base de demonstração realista carregável com 1 clique
- Backup/restauração em JSON (com revalidação anti-colisão na importação)
- Exportação em CSV com BOM UTF-8
- Reset local com confirmação

## Deploy

Repositório pronto para importar na Vercel:

1. Importar `brunorafaelnocode-hash/garra-sapucai-noc`
2. Framework preset: **Other**
3. Build command: *(vazio)* — Output directory: `.`
4. `vercel.json` já define `cleanUrls: true`

Abra `index.html` diretamente ou sirva a pasta com `python -m http.server 8080`.

## Testes automatizados (Playwright)

```bash
npm i
npx playwright install chromium
npx playwright test
```

A suíte valida DOM, navegação entre views, modal, calculadoras, staging, desmobilização, backup,
ops-workspace (fila/sync) e controles de lanterna/tema. O `playwright.config.ts` sobe o servidor
estático (`python -m http.server 4173`) automaticamente.

## Estrutura

```
index.html      UI original (inalterada)
styles.css      complementos visuais e responsividade
app.js          regras de negócio, persistência, validações e exportação
demo-data.js    dados de demonstração
vercel.json     configuração de deploy estático
README.md       documentação técnica executiva
```

---

**BRafaelS - Brasilguard Sistemas**
