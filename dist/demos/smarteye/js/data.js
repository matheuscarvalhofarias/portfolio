/**
 * PMDF SmartEye camera catalog, tactical widgets, alerts with fugitive dossiers, and layout presets.
 */

export const SCENE_MEDIA = {
  avenue: {
    videoSrc: 'assets/videos/cctv-avenue.mp4?v=5',
    posterSrc: 'assets/videos/cctv-avenue-poster.jpg?v=5'
  },
  terminal: {
    videoSrc: 'assets/videos/cctv-terminal.mp4?v=5',
    posterSrc: 'assets/videos/cctv-terminal-poster.jpg?v=5'
  },
  checkpoint: {
    videoSrc: 'assets/videos/cctv-checkpoint.mp4?v=5',
    posterSrc: 'assets/videos/cctv-checkpoint-poster.jpg?v=5'
  },
  plaza: {
    videoSrc: 'assets/videos/cctv-plaza.mp4?v=5',
    posterSrc: 'assets/videos/cctv-plaza-poster.jpg?v=5'
  },
  aerial: {
    videoSrc: 'assets/videos/cctv-checkpoint.mp4?v=5',
    posterSrc: 'assets/videos/cctv-checkpoint-poster.jpg?v=5'
  }
};

export const CAMERA_CATALOG = [
  {
    id: 'cam-01',
    code: 'CAM-01',
    name: 'Esplanada · Eixo Monumental',
    sector: '1º BPM · Plano Piloto',
    type: 'PTZ Dome',
    scene: 'avenue',
    ...SCENE_MEDIA.avenue,
    bitrate: '4.8 Mbps',
    fps: 30,
    mapPos: { x: 58, y: 44 },
    plate: 'BRA2E19',
    alertText: ''
  },
  {
    id: 'cam-02',
    code: 'CAM-02',
    name: 'Rodoviária do Plano Piloto',
    sector: '6º BPM · Centro',
    type: 'Fixa Bullet',
    scene: 'terminal',
    ...SCENE_MEDIA.terminal,
    bitrate: '4.1 Mbps',
    fps: 30,
    mapPos: { x: 54, y: 46 },
    plate: 'DFG4A11',
    alertText: 'MATCH FACIAL 96.4%'
  },
  {
    id: 'cam-03',
    code: 'CAM-03',
    name: 'EPIA Sul · Ponte das Garças',
    sector: 'BPTran · Cerco LPR',
    type: 'LPR Cortex',
    scene: 'checkpoint',
    ...SCENE_MEDIA.checkpoint,
    bitrate: '5.4 Mbps',
    fps: 60,
    mapPos: { x: 51, y: 58 },
    plate: 'JKL8841',
    alertText: 'LPR ALERTA FURTO'
  },
  {
    id: 'cam-04',
    code: 'CAM-04',
    name: 'Taguatinga · Praça do Relógio',
    sector: '2º BPM · Taguatinga',
    type: 'PTZ Dome',
    scene: 'plaza',
    ...SCENE_MEDIA.plaza,
    bitrate: '3.9 Mbps',
    fps: 30,
    mapPos: { x: 28, y: 52 },
    plate: 'PMD1900',
    alertText: 'MATCH FACIAL 92.8%'
  },
  {
    id: 'cam-05',
    code: 'CAM-05',
    name: 'Ceilândia · Av. Hélio Prates',
    sector: '8º BPM · Ceilândia',
    type: 'LPR Cortex',
    scene: 'avenue',
    ...SCENE_MEDIA.avenue,
    bitrate: '4.5 Mbps',
    fps: 30,
    mapPos: { x: 18, y: 45 },
    plate: 'QWE7C32',
    alertText: ''
  },
  {
    id: 'cam-06',
    code: 'CAM-06',
    name: 'Águas Claras · Estação Central',
    sector: '17º BPM · Águas Claras',
    type: 'Fixa Bullet',
    scene: 'terminal',
    ...SCENE_MEDIA.terminal,
    bitrate: '3.6 Mbps',
    fps: 30,
    mapPos: { x: 34, y: 58 },
    plate: 'PAZ9F04',
    alertText: ''
  },
  {
    id: 'cam-07',
    code: 'VTR-421',
    name: 'Bodycam VTR-421 · Asa Sul',
    sector: '1º BPM · Patrulha',
    type: 'Bodycam LTE',
    scene: 'checkpoint',
    ...SCENE_MEDIA.checkpoint,
    bitrate: '2.4 Mbps',
    fps: 30,
    mapPos: { x: 56, y: 53 },
    plate: 'VTR0421',
    alertText: 'EM DESLOCAMENTO'
  },
  {
    id: 'cam-08',
    code: 'FÊNIX-02',
    name: 'Drone Tático BAvOp · Setor Sul',
    sector: 'BAvOp · Aéreo',
    type: 'Drone Tático',
    scene: 'aerial',
    ...SCENE_MEDIA.aerial,
    bitrate: '6.2 Mbps',
    fps: 60,
    mapPos: { x: 46, y: 63 },
    plate: 'AEREO-02',
    alertText: ''
  },
  {
    id: 'cam-09',
    code: 'CAM-09',
    name: 'W3 Norte · Quadra 508',
    sector: '3º BPM · Asa Norte',
    type: 'Fixa Bullet',
    scene: 'plaza',
    ...SCENE_MEDIA.plaza,
    bitrate: '3.8 Mbps',
    fps: 30,
    mapPos: { x: 55, y: 34 },
    plate: 'BSB5H20',
    alertText: ''
  }
];

export const WIDGET_CATALOG = [
  {
    id: 'widget-map',
    kind: 'widget',
    widgetType: 'map',
    code: 'MAPA-DF',
    name: 'Mapa Tático DF · Setores BPM',
    sector: 'COPOM / Georreferenciado'
  },
  {
    id: 'widget-lpr',
    kind: 'widget',
    widgetType: 'lpr',
    code: 'CORTEX-IA',
    name: 'Alertas Faciais BNMP & LPR',
    sector: 'Cerco & Reconhecimento'
  },
  {
    id: 'widget-telemetry',
    kind: 'widget',
    widgetType: 'telemetry',
    code: 'REDE-360',
    name: 'Saúde da Rede & Streams',
    sector: 'Infraestrutura'
  }
];

export const INITIAL_EVENTS = [
  {
    id: 'ev-1',
    kind: 'facial',
    severity: 'critical',
    status: 'PENDENTE',
    plate: 'BNMP-4419',
    title: 'Foragido Identificado · Mandado Ativo',
    cameraId: 'cam-02',
    location: 'Rodoviária do Plano Piloto · Plataforma A',
    capturedAt: '11:24:18 BRT',
    matchScore: 96.4,
    dbImage: 'assets/alerts/fugitive-1-db.jpg',
    camImage: 'assets/alerts/fugitive-1-cam.jpg',
    box: { x: 39, y: 20, w: 21, h: 32 },
    suspect: {
      name: 'Carlos Eduardo Mendes (Fictício)',
      document: 'RG 2.948.110-SSP/DF · INFOPEN #88412',
      warrant: 'Mandado nº 0709412-55.2025.8.07.0001',
      offense: 'Art. 157 §2º CP · Roubo Majorado',
      court: 'TJDFT · Vara de Execuções Penais',
      risk: 'ALTA PERICULOSIDADE'
    },
    biometrics: [
      { label: 'Distância Interpupilar', value: '98%' },
      { label: 'Contorno Mandibular', value: '95%' },
      { label: 'Proporção Nasal / Órbitas', value: '96%' }
    ]
  },
  {
    id: 'ev-2',
    kind: 'facial',
    severity: 'critical',
    status: 'PENDENTE',
    plate: 'BNMP-7820',
    title: 'Possível Foragido · Evadido Sistema Prisional',
    cameraId: 'cam-04',
    location: 'Taguatinga · Praça do Relógio',
    capturedAt: '11:19:42 BRT',
    matchScore: 92.8,
    dbImage: 'assets/alerts/fugitive-2-db.jpg',
    camImage: 'assets/alerts/fugitive-2-cam.jpg',
    box: { x: 41, y: 18, w: 20, h: 30 },
    suspect: {
      name: 'Rafael Henrique Costa (Fictício)',
      document: 'RG 3.410.552-SSP/DF · INFOPEN #91204',
      warrant: 'Mandado nº 0712884-11.2026.8.07.0007',
      offense: 'Art. 33 Lei 11.343 · Evasão Regime Semiaberto',
      court: 'TJDFT · 2ª Vara Criminal de Taguatinga',
      risk: 'RISCO MÉDIO-ALTO'
    },
    biometrics: [
      { label: 'Distância Interpupilar', value: '94%' },
      { label: 'Contorno Craniano / Orelha', value: '91%' },
      { label: 'Proporção Nasal', value: '93%' }
    ]
  },
  {
    id: 'ev-3',
    kind: 'lpr',
    severity: 'warning',
    status: 'MONITORANDO',
    plate: 'JKL8841',
    title: 'Veículo com restrição roubo/furto (Cortex)',
    cameraId: 'cam-03',
    location: 'EPIA Sul · Ponte das Garças',
    capturedAt: '11:15:09 BRT',
    matchScore: 98.9,
    dbImage: 'assets/scenes/scene-checkpoint.jpg',
    camImage: 'assets/videos/cctv-checkpoint-poster.jpg',
    box: { x: 42, y: 54, w: 18, h: 16 },
    suspect: {
      name: 'VW Nivus Cinza · Placa JKL8841 (Fictício)',
      document: 'RENAVAM 01294827110 · Registro DETRAN-DF',
      warrant: 'Ocorrência PCDF nº 1142/2026 (Furto)',
      offense: 'Alerta Automático Cerco Eletrônico Cortex',
      court: '6º BPM / BPTran · Interceptação EPIA Sul',
      risk: 'ALERTA VEICULAR'
    },
    biometrics: [
      { label: 'Leitura OCR Mercosul', value: '99%' },
      { label: 'Classe / Cor Veicular', value: '97%' },
      { label: 'Sentido de Tráfego', value: 'Norte → Sul' }
    ]
  }
];

export const LAYOUT_PRESETS = {
  'grid-3x2': [
    { itemId: 'cam-01', kind: 'camera', col: 1, row: 1, colSpan: 4, rowSpan: 3 },
    { itemId: 'cam-02', kind: 'camera', col: 5, row: 1, colSpan: 4, rowSpan: 3 },
    { itemId: 'cam-03', kind: 'camera', col: 9, row: 1, colSpan: 4, rowSpan: 3 },
    { itemId: 'cam-04', kind: 'camera', col: 1, row: 4, colSpan: 4, rowSpan: 3 },
    { itemId: 'cam-05', kind: 'camera', col: 5, row: 4, colSpan: 4, rowSpan: 3 },
    { itemId: 'cam-06', kind: 'camera', col: 9, row: 4, colSpan: 4, rowSpan: 3 }
  ],
  'spotlight-1-5': [
    { itemId: 'cam-02', kind: 'camera', col: 1, row: 1, colSpan: 8, rowSpan: 4 },
    { itemId: 'cam-01', kind: 'camera', col: 9, row: 1, colSpan: 4, rowSpan: 2 },
    { itemId: 'cam-03', kind: 'camera', col: 9, row: 3, colSpan: 4, rowSpan: 2 },
    { itemId: 'cam-04', kind: 'camera', col: 1, row: 5, colSpan: 4, rowSpan: 2 },
    { itemId: 'cam-05', kind: 'camera', col: 5, row: 5, colSpan: 4, rowSpan: 2 },
    { itemId: 'cam-06', kind: 'camera', col: 9, row: 5, colSpan: 4, rowSpan: 2 }
  ],
  'grid-2x2': [
    { itemId: 'cam-01', kind: 'camera', col: 1, row: 1, colSpan: 6, rowSpan: 3 },
    { itemId: 'cam-02', kind: 'camera', col: 7, row: 1, colSpan: 6, rowSpan: 3 },
    { itemId: 'cam-03', kind: 'camera', col: 1, row: 4, colSpan: 6, rowSpan: 3 },
    { itemId: 'cam-04', kind: 'camera', col: 7, row: 4, colSpan: 6, rowSpan: 3 }
  ],
  'ops-command': [
    { itemId: 'cam-02', kind: 'camera', col: 1, row: 1, colSpan: 6, rowSpan: 4 },
    { itemId: 'cam-01', kind: 'camera', col: 7, row: 1, colSpan: 3, rowSpan: 2 },
    { itemId: 'cam-03', kind: 'camera', col: 10, row: 1, colSpan: 3, rowSpan: 2 },
    { itemId: 'cam-04', kind: 'camera', col: 7, row: 3, colSpan: 3, rowSpan: 2 },
    { itemId: 'cam-05', kind: 'camera', col: 10, row: 3, colSpan: 3, rowSpan: 2 },
    { itemId: 'widget-map', kind: 'widget', col: 1, row: 5, colSpan: 6, rowSpan: 2 },
    { itemId: 'widget-lpr', kind: 'widget', col: 7, row: 5, colSpan: 6, rowSpan: 2 }
  ]
};
