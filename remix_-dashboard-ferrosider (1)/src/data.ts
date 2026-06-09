import { DepartmentData, MachineData, OPData, InsightItem } from './types';

export const DEPARTMENTS: DepartmentData[] = [
  {
    id: 'dept_formadora',
    name: 'Formadora',
    production: 45857,
    refuse: 838,
    total: 46695,
    lossPercentage: 1.79,
    ops: ['114633', '114671', '114669', '114673']
  },
  {
    id: 'dept_industrializacao',
    name: 'Industrialização',
    production: 12923,
    refuse: 163,
    total: 13086,
    lossPercentage: 1.25,
    ops: ['114797']
  },
  {
    id: 'dept_corte_laser',
    name: 'Corte e Laser',
    production: 11474,
    refuse: 501,
    total: 11975,
    lossPercentage: 4.18,
    ops: ['114730', '114796', '114723', '114725']
  },
  {
    id: 'dept_corte_tubo',
    name: 'Corte de Tubo',
    production: 10745,
    refuse: 387,
    total: 11132,
    lossPercentage: 3.48,
    ops: ['114619', '114618', '112043']
  },
  {
    id: 'dept_corte_chapas',
    name: 'Célula Corte de Chapas',
    production: 5668,
    refuse: 0,
    total: 5668,
    lossPercentage: 0.00,
    ops: []
  },
  {
    id: 'dept_toyota',
    name: 'Célula Toyota',
    production: 1471,
    refuse: 187,
    total: 1658,
    lossPercentage: 11.29,
    ops: ['114700']
  }
];

export const MACHINES: MachineData[] = [
  {
    id: 'mach_lt115',
    name: 'LT115 - NOVO',
    departmentId: 'dept_formadora',
    production: 19268,
    refuse: 141,
    total: 19409,
    lossPercentage: 0.73,
    stopsCount: 3,
    stoppedTimeHours: 1.5,
    workedTimeHours: 22.5,
    ops: ['114633', '114671', '114669', '114673']
  },
  {
    id: 'mach_lt030',
    name: 'LT030 - NOVO',
    departmentId: 'dept_corte_tubo',
    production: 13961,
    refuse: 454,
    total: 14415,
    lossPercentage: 3.15,
    stopsCount: 8,
    stoppedTimeHours: 4.2,
    workedTimeHours: 19.8,
    ops: ['114619', '114618', '112043']
  },
  {
    id: 'mach_log14',
    name: 'LOG14',
    departmentId: 'dept_industrializacao',
    production: 12923,
    refuse: 163,
    total: 13086,
    lossPercentage: 1.25,
    stopsCount: 2,
    stoppedTimeHours: 0.8,
    workedTimeHours: 23.2,
    ops: ['114797']
  },
  {
    id: 'mach_mt002',
    name: 'MT002 - NOVO',
    departmentId: 'dept_formadora',
    production: 9929,
    refuse: 363,
    total: 10292,
    lossPercentage: 3.53,
    stopsCount: 6,
    stoppedTimeHours: 3.1,
    workedTimeHours: 20.9,
    ops: ['114686', '114798', '114685']
  },
  {
    id: 'mach_laser10',
    name: 'LASER 10 - NOVO',
    departmentId: 'dept_corte_laser',
    production: 7784,
    refuse: 427,
    total: 8211,
    lossPercentage: 5.20,
    stopsCount: 7,
    stoppedTimeHours: 5.0,
    workedTimeHours: 19.0,
    ops: ['114730', '114796', '114723']
  },
  {
    id: 'mach_pd204',
    name: 'PD204 - NOVO',
    departmentId: 'dept_formadora',
    production: 2333,
    refuse: 103,
    total: 2436,
    lossPercentage: 4.42,
    stopsCount: 4,
    stoppedTimeHours: 2.0,
    workedTimeHours: 22.0,
    ops: ['114472']
  },
  {
    id: 'mach_but11',
    name: 'BUT11 - NOVO',
    departmentId: 'dept_formadora',
    production: 2298,
    refuse: 66,
    total: 2364,
    lossPercentage: 2.87,
    stopsCount: 3,
    stoppedTimeHours: 1.2,
    workedTimeHours: 22.8,
    ops: []
  },
  {
    id: 'mach_laser2',
    name: 'LASER 2 - NOVO',
    departmentId: 'dept_corte_laser',
    production: 2136,
    refuse: 45,
    total: 2181,
    lossPercentage: 2.06,
    stopsCount: 2,
    stoppedTimeHours: 0.5,
    workedTimeHours: 23.5,
    ops: ['114725']
  },
  {
    id: 'mach_omp03',
    name: 'OMP03 - NOVO',
    departmentId: 'dept_formadora',
    production: 2127,
    refuse: 42,
    total: 2169,
    lossPercentage: 1.94,
    stopsCount: 1,
    stoppedTimeHours: 0.4,
    workedTimeHours: 23.6,
    ops: []
  },
  {
    id: 'mach_pd201',
    name: 'PD201 - NOVO',
    departmentId: 'dept_formadora',
    production: 1840,
    refuse: 93,
    total: 1933,
    lossPercentage: 4.81,
    stopsCount: 5,
    stoppedTimeHours: 2.8,
    workedTimeHours: 21.2,
    ops: []
  },
  {
    id: 'mach_toyota',
    name: 'CÉLULA TOYOTA',
    departmentId: 'dept_toyota',
    production: 1471,
    refuse: 187,
    total: 1658,
    lossPercentage: 11.29,
    stopsCount: 4,
    stoppedTimeHours: 2.5,
    workedTimeHours: 21.5,
    ops: ['114700']
  },
  {
    id: 'mach_outros',
    name: 'SEM IMOBILIZADO / OUTROS',
    departmentId: 'dept_corte_chapas',
    production: 1201,
    refuse: 60,
    total: 1261,
    lossPercentage: 4.76,
    stopsCount: 0,
    stoppedTimeHours: 0,
    workedTimeHours: 24,
    ops: []
  }
];

export const OPS_PRODUTIVIDADE: OPData[] = [
  { opNumber: '114797', machineName: 'LOG14', departmentName: 'Industrialização', production: 12923, refuse: 163, total: 13086, lossPercentage: 1.25, date: '21/05/2026' },
  { opNumber: '114633', machineName: 'LT115 - NOVO', departmentName: 'Formadora', production: 6610, refuse: 14, total: 6624, lossPercentage: 0.21, date: '21/05/2026' },
  { opNumber: '114671', machineName: 'LT115 - NOVO', departmentName: 'Formadora', production: 4636, refuse: 31, total: 4667, lossPercentage: 0.66, date: '21/05/2026' },
  { opNumber: '114669', machineName: 'LT115 - NOVO', departmentName: 'Formadora', production: 4573, refuse: 42, total: 4615, lossPercentage: 0.91, date: '21/05/2026' },
  { opNumber: '114686', machineName: 'MT002 - NOVO', departmentName: 'Formadora', production: 4568, refuse: 221, total: 4789, lossPercentage: 4.84, date: '21/05/2026' },
  { opNumber: '114798', machineName: 'MT002 - NOVO', departmentName: 'Formadora', production: 3492, refuse: 83, total: 3575, lossPercentage: 2.38, date: '21/05/2026' },
  { opNumber: '114673', machineName: 'LT115 - NOVO', departmentName: 'Formadora', production: 3449, refuse: 54, total: 3503, lossPercentage: 1.54, date: '21/05/2026' },
  { opNumber: '114730', machineName: 'LASER 10 - NOVO', departmentName: 'Corte e Laser', production: 2851, refuse: 103, total: 2954, lossPercentage: 3.61, date: '21/05/2026' },
  { opNumber: '114619', machineName: 'LT030 - NOVO', departmentName: 'Corte de Tubo', production: 2637, refuse: 53, total: 2690, lossPercentage: 1.97, date: '21/05/2026' },
  { opNumber: '114618', machineName: 'LT030 - NOVO', departmentName: 'Corte de Tubo', production: 2625, refuse: 47, total: 2672, lossPercentage: 1.76, date: '21/05/2026' }
];

export const OPS_REFUGO: OPData[] = [
  { opNumber: '112043', machineName: 'LT030 - NOVO', departmentName: 'Corte de Tubo', production: 678, refuse: 177, total: 855, lossPercentage: 20.70, date: '21/05/2026' },
  { opNumber: '114700', machineName: 'CÉLULA TOYOTA', departmentName: 'Célula Toyota', production: 582, refuse: 124, total: 706, lossPercentage: 17.56, date: '21/05/2026' },
  { opNumber: '114796', machineName: 'LASER 10 - NOVO', departmentName: 'Corte e Laser', production: 1212, refuse: 206, total: 1418, lossPercentage: 14.53, date: '21/05/2026' },
  { opNumber: '114472', machineName: 'PD204 - NOVO', departmentName: 'Formadora', production: 726, refuse: 60, total: 786, lossPercentage: 7.63, date: '21/05/2026' },
  { opNumber: '114723', machineName: 'LASER 10 - NOVO', departmentName: 'Corte e Laser', production: 1318, refuse: 87, total: 1405, lossPercentage: 6.19, date: '21/05/2026' },
  { opNumber: '114686', machineName: 'MT002 - NOVO', departmentName: 'Formadora', production: 4568, refuse: 221, total: 4789, lossPercentage: 4.84, date: '21/05/2026' },
  { opNumber: '114730', machineName: 'LASER 10 - NOVO', departmentName: 'Corte e Laser', production: 2851, refuse: 103, total: 2954, lossPercentage: 3.61, date: '21/05/2026' },
  { opNumber: '114685', machineName: 'MT002 - NOVO', departmentName: 'Formadora', production: 1808, refuse: 59, total: 1867, lossPercentage: 3.16, date: '21/05/2026' },
  { opNumber: '114798', machineName: 'MT002 - NOVO', departmentName: 'Formadora', production: 3492, refuse: 83, total: 3575, lossPercentage: 2.38, date: '21/05/2026' },
  { opNumber: '114725', machineName: 'LASER 2 - NOVO', departmentName: 'Corte e Laser', production: 1030, refuse: 22, total: 1052, lossPercentage: 2.09, date: '21/05/2026' }
];

export const INSIGHTS: InsightItem[] = [
  {
    id: 'in_pos_1',
    type: 'positive',
    text: 'LT115 apresentou maior volume produtivo com baixo índice de perda (0,73%).',
    targetId: 'mach_lt115',
    targetType: 'machine'
  },
  {
    id: 'in_pos_2',
    type: 'positive',
    text: 'LOG14 manteve alta produtividade e baixo refugo (1,25%).',
    targetId: 'mach_log14',
    targetType: 'machine'
  },
  {
    id: 'in_pos_3',
    type: 'positive',
    text: 'Célula Corte de Chapas operou sem geração de refugo no período.',
    targetId: 'dept_corte_chapas',
    targetType: 'department'
  },
  {
    id: 'in_att_1',
    type: 'attention',
    text: 'LT030 apresentou operação com perda acima de 20% em uma OP específica (OP 112043: 20,70%).',
    targetId: 'mach_lt030',
    targetType: 'machine'
  },
  {
    id: 'in_att_2',
    type: 'attention',
    text: 'LASER 10 concentrou parte relevante dos refugos do dia com 427 kg acumulados.',
    targetId: 'mach_laser10',
    targetType: 'machine'
  },
  {
    id: 'in_att_3',
    type: 'attention',
    text: 'Célula Toyota apresentou índice elevado de perda geral em OP específica (OP 114700: 17,56%).',
    targetId: 'mach_toyota',
    targetType: 'machine'
  },
  {
    id: 'in_att_4',
    type: 'attention',
    text: 'MT002 apresentou volume relevante de refugo acumulado (363 kg, perda de 3,53%).',
    targetId: 'mach_mt002',
    targetType: 'machine'
  }
];
