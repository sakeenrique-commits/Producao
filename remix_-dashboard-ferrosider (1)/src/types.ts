export interface DepartmentData {
  id: string;
  name: string;
  production: number; // in kg
  refuse: number; // in kg
  total: number; // in kg
  lossPercentage: number; // %
  ops: string[];
}

export interface MachineData {
  id: string;
  name: string;
  departmentId: string;
  production: number; // in kg
  refuse: number; // in kg
  total: number; // in kg
  lossPercentage: number; // %
  stopsCount: number;
  stoppedTimeHours: number;
  workedTimeHours: number;
  ops: string[];
}

export interface OPData {
  opNumber: string;
  machineName: string;
  departmentName: string;
  production: number; // in kg
  refuse: number; // in kg
  total: number; // in kg
  lossPercentage: number; // %
  date: string;
}

export interface InsightItem {
  id: string;
  type: 'positive' | 'attention';
  text: string;
  targetId?: string; // ID of the machine or department it relates to
  targetType?: 'machine' | 'department';
}

export interface StopMotiveData {
  machine: string;
  motive: string;
  occurrences: number;
  durationHours: number;
}

export interface MonthlyEvolutionData {
  month: number;
  monthName: string;
  production: number; // in kg
  refuse: number; // in kg
  lossPercentage: number; // %
}


