# GARRA Sapucaí NOC v2.0

Painel web **mobile-first** de engenharia e logística de campo para implantação de **300 câmeras** na Marquês de Sapucaí.

- **Instalação:** 60 dias
- **Desmobilização:** 15 dias (conferência patrimonial, meta perda zero)
- **Hospedagem:** estática, zero-server-cost (Vercel + GitHub)

## Stack

- HTML5 semântico
- Tailwind CSS via CDN
- JavaScript Vanilla (ES6+)
- Sem build server-side

## Funcionalidades

### Matriz Híbrida de Pontos CFTV
Cadastro e edição com categorias:
- **IP PoE:** Switch gerenciável, porta, VLAN, consumo PoE
- **IP Fibra:** Conversor/SFP, caixa hermética, fibra/par, switch/OLT
- **DVR Multi-HD:** Coaxial/Balun, NVR/DVR, canal, comprimento

Campos comuns: ID do ponto, nome, setor, status, IP, subnet, MAC, número de série, responsável, observações.

### Trava Anti-Colisão Inteligente
Bloqueio automático no formulário em caso de duplicidade de:
- Endereço IP na mesma subnet
- Endereço MAC
- Número de Série
- ID do Ponto
- Canal no mesmo NVR/DVR (categoria DVR Multi-HD)

A validação também é aplicada na importação de JSON.

### Pipeline de Ciclo de Vida
Status em 1 toque:
- Staging / Bancada
- Instalada em Campo
- Online / Validada em VMS
- Falha / Alerta
- Recolhida (Desmobilização)

### Checklist de Bancada (Staging)
Itens obrigatórios por equipamento antes de liberar para campo:
- Firmware atualizado
- Senha padrão alterada
- Codec H.265 / H.265+ configurado
- Etiqueta física ID+IP+Setor+Canal colada

### Calculadora de Engenharia CFTV
- **Banda Agregada:** Mbps total por codec (H.264/H.265), resolução e FPS
- **Storage:** TB necessários com margem técnica configurável (+15% padrão para RAID/FS)
- **PoE Budget:** Watts totais vs. capacidade do switch com alerta de margem de segurança

### Persistência e Portabilidade Data-First
- Salvamento automático em `LocalStorage`
- Dados de demonstração realistas carregáveis com 1 clique
- Backup/restauração em JSON
- Exportação em CSV

## Uso local

Abra `index.html` em um navegador moderno, ou sirva a pasta com qualquer servidor estático:

```bash
# Python
python -m http.server 8080

# Node (npx)
npx serve .
```

## Deploy na Vercel

1. Repositório no GitHub conectado à Vercel
2. Framework preset: **Other**
3. Build command: *(vazio)*
4. Output directory: `.`

O projeto é 100% estático; não requer build.

## Estrutura

```text
.
├── index.html      # UI principal (HTML semântico)
├── styles.css      # Complementos visuais ao Tailwind
├── app.js          # Lógica, validações, persistência, exportação
├── demo-data.js    # Dados de demonstração realistas
└── README.md
```

## Observações

- Os dados ficam no navegador do usuário (LocalStorage). Use backup JSON para portabilidade.
- O cálculo de banda é estimativa por bitrate típico; valide com o fabricante/modelo real.
- Nenhum dado é enviado a servidores externos, exceto o CDN do Tailwind. Para ambiente offline/air-gapped, substitua por build local do Tailwind.