/* Dados de demonstração realistas - GARRA Sapucaí NOC v2.0
 * 24 pontos representativos (amostra) cobrindo as 3 categorias e 5 status.
 * Carregáveis com 1 clique pela UI.
 */
window.GARRA_DEMO_DATA = (function () {
  const now = '2026-12-01T12:00:00.000Z';
  const base = {
    updatedAt: now,
    staging: { firmware: false, senha: false, codec: false, etiqueta: false },
    recolhimento: { conferido: false, data: null, responsavel: '' }
  };
  const p = (o) => Object.assign({
    id: cryptoId(),
    createdAt: now,
    obs: '',
    responsavel: '',
    poeW: '',
    switchId: '', portaSwitch: '', vlan: '',
    conversorSfp: '', caixaHermetica: '', fibraPar: '', switchFibra: '',
    nvrDvr: '', canal: '', tipoCabo: '', comprimentoM: '',
    ...base
  }, o);

  function cryptoId() {
    if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Math.random().toString(36).slice(2, 12);
  }

  return [
    p({pointId:'CAM-S01-001', nome:'Apoteose Portão A', setor:'Setor 01 - Apoteose', categoria:'IP_POE', status:'ONLINE', ip:'10.20.1.11', subnet:'10.20.1.0/24', mac:'AA:BB:CC:01:01:01', serial:'SN-POE-0001', switchId:'SW-S01-A', portaSwitch:'Gi1/0/1', vlan:'120', poeW:12, responsavel:'Eq. Alfa', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S01-002', nome:'Apoteose Portão B', setor:'Setor 01 - Apoteose', categoria:'IP_POE', status:'INSTALADA', ip:'10.20.1.12', subnet:'10.20.1.0/24', mac:'AA:BB:CC:01:01:02', serial:'SN-POE-0002', switchId:'SW-S01-A', portaSwitch:'Gi1/0/2', vlan:'120', poeW:12, responsavel:'Eq. Alfa', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S01-003', nome:'Apoteose Arquibancada 1', setor:'Setor 01 - Apoteose', categoria:'IP_POE', status:'STAGING', ip:'10.20.1.13', subnet:'10.20.1.0/24', mac:'AA:BB:CC:01:01:03', serial:'SN-POE-0003', switchId:'SW-S01-A', portaSwitch:'Gi1/0/3', vlan:'120', poeW:10, responsavel:'Eq. Alfa', staging:{firmware:true,senha:true,codec:false,etiqueta:false}}),
    p({pointId:'CAM-S01-004', nome:'Apoteose Arquibancada 2', setor:'Setor 01 - Apoteose', categoria:'IP_POE', status:'FALHA', ip:'10.20.1.14', subnet:'10.20.1.0/24', mac:'AA:BB:CC:01:01:04', serial:'SN-POE-0004', switchId:'SW-S01-A', portaSwitch:'Gi1/0/4', vlan:'120', poeW:12, responsavel:'Eq. Alfa', obs:'Sem link no switch - verificar patch cord', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),

    p({pointId:'CAM-S02-001', nome:'Setor 2 Torre A', setor:'Setor 02', categoria:'IP_FIBRA', status:'ONLINE', ip:'10.20.2.21', subnet:'10.20.2.0/24', mac:'AA:BB:CC:02:02:01', serial:'SN-FIB-0001', conversorSfp:'CONV-S02-01', caixaHermetica:'CX-HERM-02A', fibraPar:'FO-02/01', switchFibra:'SW-CORE-01', responsavel:'Eq. Bravo', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S02-002', nome:'Setor 2 Torre B', setor:'Setor 02', categoria:'IP_FIBRA', status:'INSTALADA', ip:'10.20.2.22', subnet:'10.20.2.0/24', mac:'AA:BB:CC:02:02:02', serial:'SN-FIB-0002', conversorSfp:'CONV-S02-02', caixaHermetica:'CX-HERM-02B', fibraPar:'FO-02/02', switchFibra:'SW-CORE-01', responsavel:'Eq. Bravo', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S02-003', nome:'Setor 2 Passarela', setor:'Setor 02', categoria:'IP_FIBRA', status:'STAGING', ip:'10.20.2.23', subnet:'10.20.2.0/24', mac:'AA:BB:CC:02:02:03', serial:'SN-FIB-0003', conversorSfp:'CONV-S02-03', caixaHermetica:'CX-HERM-02C', fibraPar:'FO-02/03', switchFibra:'SW-CORE-01', responsavel:'Eq. Bravo', staging:{firmware:true,senha:false,codec:false,etiqueta:true}}),
    p({pointId:'CAM-S02-004', nome:'Setor 2 Perímetro', setor:'Setor 02', categoria:'IP_FIBRA', status:'RECOLHIDA', ip:'10.20.2.24', subnet:'10.20.2.0/24', mac:'AA:BB:CC:02:02:04', serial:'SN-FIB-0004', conversorSfp:'CONV-S02-04', caixaHermetica:'CX-HERM-02D', fibraPar:'FO-02/04', switchFibra:'SW-CORE-01', responsavel:'Eq. Bravo', staging:{firmware:true,senha:true,codec:true,etiqueta:true}, recolhimento:{conferido:true,data:'2026-12-01',responsavel:'Eq. Bravo'}}),

    p({pointId:'CAM-S03-001', nome:'Camarote A - Cam 1', setor:'Setor 03 - Camarotes', categoria:'DVR_MULTIHD', status:'ONLINE', ip:'', subnet:'', mac:'', serial:'SN-DVR-0001', nvrDvr:'DVR-S03-01', canal:'01', tipoCabo:'Coaxial RG59 + Balun', comprimentoM:45, responsavel:'Eq. Charlie', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S03-002', nome:'Camarote A - Cam 2', setor:'Setor 03 - Camarotes', categoria:'DVR_MULTIHD', status:'ONLINE', ip:'', subnet:'', mac:'', serial:'SN-DVR-0002', nvrDvr:'DVR-S03-01', canal:'02', tipoCabo:'Coaxial RG59 + Balun', comprimentoM:52, responsavel:'Eq. Charlie', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S03-003', nome:'Camarote A - Cam 3', setor:'Setor 03 - Camarotes', categoria:'DVR_MULTIHD', status:'INSTALADA', ip:'', subnet:'', mac:'', serial:'SN-DVR-0003', nvrDvr:'DVR-S03-01', canal:'03', tipoCabo:'Coaxial RG59 + Balun', comprimentoM:60, responsavel:'Eq. Charlie', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S03-004', nome:'Camarote B - Cam 1', setor:'Setor 03 - Camarotes', categoria:'DVR_MULTIHD', status:'FALHA', ip:'', subnet:'', mac:'', serial:'SN-DVR-0004', nvrDvr:'DVR-S03-01', canal:'04', tipoCabo:'Coaxial RG59 + Balun', comprimentoM:70, responsavel:'Eq. Charlie', obs:'Ruído na imagem - revisar aterramento/balun', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S03-005', nome:'Camarote B - Cam 2', setor:'Setor 03 - Camarotes', categoria:'DVR_MULTIHD', status:'STAGING', ip:'', subnet:'', mac:'', serial:'SN-DVR-0005', nvrDvr:'DVR-S03-01', canal:'05', tipoCabo:'Coaxial RG59 + Balun', comprimentoM:55, responsavel:'Eq. Charlie', staging:{firmware:false,senha:false,codec:false,etiqueta:false}}),

    p({pointId:'CAM-S04-001', nome:'Dispersão Norte', setor:'Setor 04 - Dispersão', categoria:'IP_POE', status:'ONLINE', ip:'10.20.4.41', subnet:'10.20.4.0/24', mac:'AA:BB:CC:04:04:01', serial:'SN-POE-0101', switchId:'SW-S04-A', portaSwitch:'Gi1/0/1', vlan:'140', poeW:15, responsavel:'Eq. Delta', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S04-002', nome:'Dispersão Sul', setor:'Setor 04 - Dispersão', categoria:'IP_POE', status:'ONLINE', ip:'10.20.4.42', subnet:'10.20.4.0/24', mac:'AA:BB:CC:04:04:02', serial:'SN-POE-0102', switchId:'SW-S04-A', portaSwitch:'Gi1/0/2', vlan:'140', poeW:15, responsavel:'Eq. Delta', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S04-003', nome:'Dispersão Leste', setor:'Setor 04 - Dispersão', categoria:'IP_POE', status:'INSTALADA', ip:'10.20.4.43', subnet:'10.20.4.0/24', mac:'AA:BB:CC:04:04:03', serial:'SN-POE-0103', switchId:'SW-S04-A', portaSwitch:'Gi1/0/3', vlan:'140', poeW:12, responsavel:'Eq. Delta', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S04-004', nome:'Dispersão Oeste', setor:'Setor 04 - Dispersão', categoria:'IP_FIBRA', status:'INSTALADA', ip:'10.20.4.44', subnet:'10.20.4.0/24', mac:'AA:BB:CC:04:04:04', serial:'SN-FIB-0104', conversorSfp:'CONV-S04-01', caixaHermetica:'CX-HERM-04A', fibraPar:'FO-04/01', switchFibra:'SW-CORE-02', responsavel:'Eq. Delta', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),

    p({pointId:'CAM-S05-001', nome:'Concentração Entrada 1', setor:'Setor 05 - Concentração', categoria:'IP_POE', status:'ONLINE', ip:'10.20.5.51', subnet:'10.20.5.0/24', mac:'AA:BB:CC:05:05:01', serial:'SN-POE-0201', switchId:'SW-S05-A', portaSwitch:'Gi1/0/1', vlan:'150', poeW:12, responsavel:'Eq. Echo', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S05-002', nome:'Concentração Entrada 2', setor:'Setor 05 - Concentração', categoria:'IP_POE', status:'STAGING', ip:'10.20.5.52', subnet:'10.20.5.0/24', mac:'AA:BB:CC:05:05:02', serial:'SN-POE-0202', switchId:'SW-S05-A', portaSwitch:'Gi1/0/2', vlan:'150', poeW:12, responsavel:'Eq. Echo', staging:{firmware:true,senha:true,codec:true,etiqueta:false}}),
    p({pointId:'CAM-S05-003', nome:'Concentração Saída', setor:'Setor 05 - Concentração', categoria:'DVR_MULTIHD', status:'ONLINE', ip:'', subnet:'', mac:'', serial:'SN-DVR-0201', nvrDvr:'DVR-S05-01', canal:'01', tipoCabo:'Coaxial RG6 + Balun', comprimentoM:35, responsavel:'Eq. Echo', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S05-004', nome:'Concentração Lateral', setor:'Setor 05 - Concentração', categoria:'DVR_MULTIHD', status:'RECOLHIDA', ip:'', subnet:'', mac:'', serial:'SN-DVR-0202', nvrDvr:'DVR-S05-01', canal:'02', tipoCabo:'Coaxial RG6 + Balun', comprimentoM:40, responsavel:'Eq. Echo', staging:{firmware:true,senha:true,codec:true,etiqueta:true}, recolhimento:{conferido:true,data:'2026-12-01',responsavel:'Eq. Echo'}}),
    p({pointId:'CAM-S06-001', nome:'Pista Central 01', setor:'Setor 06 - Pista', categoria:'IP_FIBRA', status:'ONLINE', ip:'10.20.6.61', subnet:'10.20.6.0/24', mac:'AA:BB:CC:06:06:01', serial:'SN-FIB-0201', conversorSfp:'CONV-S06-01', caixaHermetica:'CX-HERM-06A', fibraPar:'FO-06/01', switchFibra:'SW-CORE-02', responsavel:'Eq. Foxtrot', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S06-002', nome:'Pista Central 02', setor:'Setor 06 - Pista', categoria:'IP_FIBRA', status:'FALHA', ip:'10.20.6.62', subnet:'10.20.6.0/24', mac:'AA:BB:CC:06:06:02', serial:'SN-FIB-0202', conversorSfp:'CONV-S06-02', caixaHermetica:'CX-HERM-06B', fibraPar:'FO-06/02', switchFibra:'SW-CORE-02', responsavel:'Eq. Foxtrot', obs:'Conversor sem energia - checar fonte 12V', staging:{firmware:true,senha:true,codec:true,etiqueta:true}}),
    p({pointId:'CAM-S06-003', nome:'Pista Central 03', setor:'Setor 06 - Pista', categoria:'IP_POE', status:'INSTALADA', ip:'10.20.6.63', subnet:'10.20.6.0/24', mac:'AA:BB:CC:06:06:03', serial:'SN-POE-0301', switchId:'SW-S06-A', portaSwitch:'Gi1/0/5', vlan:'160', poeW:12, responsavel:'Eq. Foxtrot', staging:{firmware:true,senha:true,codec:true,etiqueta:true}})
  ];
})();
