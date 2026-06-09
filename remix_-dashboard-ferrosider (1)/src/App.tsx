import React, { useState, useMemo, useEffect } from 'react';
import {
  DEPARTMENTS,
  MACHINES,
  OPS_PRODUTIVIDADE,
  OPS_REFUGO
} from './data';
import { DepartmentData, MachineData, OPData, InsightItem, StopMotiveData, MonthlyEvolutionData } from './types';
import MetricCard from './components/MetricCard';
import InsightsPanel from './components/InsightsPanel';
import OPLists from './components/OPLists';
import BICharts from './components/BICharts';
import SimulationTab from './components/SimulationTab';
import StopsMotivePanel from './components/StopsMotivePanel';
import MonthlyEvolutionChart from './components/MonthlyEvolutionChart';
import ExcelSpreadsheet from './components/ExcelSpreadsheet';
import { 
  BarChart3, 
  Settings, 
  Search, 
  TrendingUp, 
  TrendingDown,
  Building2, 
  Cpu, 
  Calendar, 
  Filter, 
  X, 
  Maximize2, 
  Sparkles, 
  ShieldAlert,
  HardHat,
  ArrowUpDown,
  Download,
  Check,
  ChevronRight,
  Info,
  Factory,
  Trash2,
  Cog,
  Database,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Cache do lado do cliente para poupar requisições de IA gerais ao alternar datas ou setores
const clientGeneralInsightsCache = new Map<string, InsightItem[]>();

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'accumulated' | 'charts' | 'simulation' | 'stops'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'dashboard' || tab === 'accumulated' || tab === 'charts' || tab === 'simulation' || tab === 'stops') {
        return tab;
      }
    }
    return 'dashboard';
  });
  const [activeFilter, setActiveFilter] = useState<{ type: 'machine' | 'department'; id: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<'all' | 'high_loss' | 'zero_loss' | 'high_prod'>('all');
  const [selectedOp, setSelectedOp] = useState<OPData | null>(null);

  // Estados de Conexão com Banco de Dados PostgreSQL Real
  const [startDate, setStartDate] = useState('2026-05-21');
  const [endDate, setEndDate] = useState('2026-05-21');
  const [departments, setDepartments] = useState<DepartmentData[]>(DEPARTMENTS);
  const [machines, setMachines] = useState<MachineData[]>(MACHINES);
  const [stopsMotive, setStopsMotive] = useState<StopMotiveData[]>([]);
  const [opsProdutividade, setOpsProdutividade] = useState<OPData[]>(OPS_PRODUTIVIDADE);
  const [opsRefugo, setOpsRefugo] = useState<OPData[]>(OPS_REFUGO);
  const [dbSource, setDbSource] = useState<'database' | 'cache'>('cache');
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; message: string; config?: any } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [conError, setConError] = useState<string | null>(null);

  // Estados de Acumulado do Ano (Ano Corrente por padrão, editável)
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [accumulatedDepts, setAccumulatedDepts] = useState<DepartmentData[]>([]);
  const [accumulatedMachines, setAccumulatedMachines] = useState<MachineData[]>([]);
  const [accumulatedStopsMotive, setAccumulatedStopsMotive] = useState<StopMotiveData[]>([]);
  const [accumulatedOpsProdutividade, setAccumulatedOpsProdutividade] = useState<OPData[]>([]);
  const [accumulatedOpsRefugo, setAccumulatedOpsRefugo] = useState<OPData[]>([]);
  const [accumulatedMonthlyEvolution, setAccumulatedMonthlyEvolution] = useState<MonthlyEvolutionData[]>([]);
  const [accumulatedDbSource, setAccumulatedDbSource] = useState<'database' | 'cache'>('cache');
  const [isAccumulatedLoading, setIsAccumulatedLoading] = useState(false);
  const [accumulatedError, setAccumulatedError] = useState<string | null>(null);

  // Estados para Inteligência Artificial Gratuita (Gemini)
  const [insights, setInsights] = useState<InsightItem[]>([]);
  const [isGeneratingAI, setIsGeneratingAI] = useState<boolean>(false);
  const [aiSource, setAiSource] = useState<'gemini' | 'heuristic'>('heuristic');
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  // Estados dos insights para o Acumulado
  const [accumulatedInsights, setAccumulatedInsights] = useState<InsightItem[]>([]);
  const [isAccumulatedGeneratingAI, setIsAccumulatedGeneratingAI] = useState<boolean>(false);
  const [accumulatedAiSource, setAccumulatedAiSource] = useState<'gemini' | 'heuristic'>('heuristic');
  const [accumulatedQuotaExceeded, setAccumulatedQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    // 1. Consultar status do PostgreSQL
    fetch('/api/db-status')
      .then((res) => res.json())
      .then((data) => {
        setDbStatus(data);
      })
      .catch((err) => {
        console.error("Erro ao obter status da conexao PostgreSQL:", err);
        setDbStatus({ connected: false, message: "Host temporariamente offline ou bloqueado por regras de rede (firewall)." });
      });
  }, []);

  useEffect(() => {
    // 2. Consultar dados do banco de dados agregados por período
    setIsLoading(true);
    setConError(null);
    fetch(`/api/dashboard-data?startDate=${startDate}&endDate=${endDate}`)
      .then((res) => {
        if (!res.ok) throw new Error("Erro HTTP ao carregar os dados.");
        return res.json();
      })
      .then((data) => {
        if (data && data.success) {
          setDepartments(data.departments);
          setMachines(data.machines);
          setStopsMotive(data.stopsMotive || []);
          setDbSource(data.source);
          
          if (data.opsProductive && data.opsProductive.length > 0 && data.opsRefuse && data.opsRefuse.length > 0) {
            setOpsProdutividade(data.opsProductive);
            setOpsRefugo(data.opsRefuse);
          } else {
            // Gerar OPs dinamicamente dos dados do Postgres (backward compatibility/fallback)
            const fetchedOps: OPData[] = [];
            data.machines.forEach((mach: any) => {
              if (mach.ops && mach.ops.length > 0) {
                mach.ops.forEach((opNum: string) => {
                  if (opNum && opNum.trim() !== '') {
                    fetchedOps.push({
                      opNumber: opNum,
                      machineName: mach.name,
                      departmentName: mach.departmentId === 'dept_corte_laser' ? 'Corte e Laser' :
                                      mach.departmentId === 'dept_corte_tubo' ? 'Corte de Tubo' :
                                      mach.departmentId === 'dept_industrializacao' ? 'Industrialização' :
                                      mach.departmentId === 'dept_toyota' ? 'Célula Toyota' : 'Formadora',
                      production: Math.round((mach.production / mach.ops.length) * 100) / 100,
                      refuse: Math.round((mach.refuse / mach.ops.length) * 100) / 100,
                      total: Math.round((mach.total / mach.ops.length) * 100) / 100,
                      lossPercentage: mach.lossPercentage,
                      date: startDate === endDate 
                        ? startDate.split("-").reverse().join("/") 
                        : `${startDate.split("-").reverse().join("/")} a ${endDate.split("-").reverse().join("/")}`
                    });
                  }
                });
              }
            });

            if (fetchedOps.length > 0) {
              setOpsProdutividade([...fetchedOps].sort((a,b) => b.production - a.production).slice(0, 10));
              setOpsRefugo([...fetchedOps].sort((a,b) => b.lossPercentage - a.lossPercentage || b.refuse - a.refuse).slice(0, 10));
            } else {
              setOpsProdutividade(OPS_PRODUTIVIDADE);
              setOpsRefugo(OPS_REFUGO);
            }
          }
        } else {
          setDbSource('cache');
          setDepartments(DEPARTMENTS);
          setMachines(MACHINES);
          setStopsMotive(data.stopsMotive || []);
          setOpsProdutividade(OPS_PRODUTIVIDADE);
          setOpsRefugo(OPS_REFUGO);
          setConError(data.error || "Utilizando base local.");
        }
      })
      .catch((err) => {
        console.error("Erro ao buscar dados do painel:", err);
        setDbSource('cache');
        setDepartments(DEPARTMENTS);
        setMachines(MACHINES);
        setStopsMotive([]);
        setOpsProdutividade(OPS_PRODUTIVIDADE);
        setOpsRefugo(OPS_REFUGO);
        setConError("Incapaz de conectar ao banco. Dados em modo de visualização local offline.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [startDate, endDate]);

  // Carrega dados acumulados ao iniciar ou quando selectedYear mudar
  useEffect(() => {
    setIsAccumulatedLoading(true);
    setAccumulatedError(null);
    fetch(`/api/accumulated-data?year=${selectedYear}`)
      .then((res) => {
        if (!res.ok) throw new Error("Erro HTTP ao carregar os dados acumulados.");
        return res.json();
      })
      .then((data) => {
        if (data) {
          setAccumulatedDepts(data.departments || []);
          setAccumulatedMachines(data.machines || []);
          setAccumulatedStopsMotive(data.stopsMotive || []);
          setAccumulatedOpsProdutividade(data.opsProductive || []);
          setAccumulatedOpsRefugo(data.opsRefuse || []);
          setAccumulatedMonthlyEvolution(data.monthlyEvolution || []);
          setAccumulatedDbSource(data.source);
        }
      })
      .catch((err) => {
        console.error("Erro ao obter dados acumulados:", err);
        setAccumulatedError("Erro de comunicação ao puxar dados acumulados.");
      })
      .finally(() => {
        setIsAccumulatedLoading(false);
      });
  }, [selectedYear]);

  // Sorting state for Tables
  const [deptSortField, setDeptSortField] = useState<keyof DepartmentData | 'name'>('production');
  const [deptSortAsc, setDeptSortAsc] = useState<boolean>(false);
  const [machSortField, setMachSortField] = useState<keyof MachineData | 'name'>('production');
  const [machSortAsc, setMachSortAsc] = useState<boolean>(false);

  // State to simulate export animation
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Core formatting helpers
  const formatValKg = (num: number) => Math.round(num).toLocaleString('pt-BR');
  const formatKg = (num: number) => formatValKg(num) + ' kg';
  const formatPercent = (num: number) => num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';

  // Find entity helper
  const filteredEntityName = useMemo(() => {
    if (!activeFilter) return null;
    const currentDepts = activeTab === 'accumulated' ? accumulatedDepts : departments;
    const currentMachines = activeTab === 'accumulated' ? accumulatedMachines : machines;
    if (activeFilter.type === 'department') {
      return currentDepts.find(d => d.id === activeFilter.id)?.name || null;
    } else {
      return currentMachines.find(m => m.id === activeFilter.id)?.name || null;
    }
  }, [activeFilter, activeTab, departments, machines, accumulatedDepts, accumulatedMachines]);

  // Compute stats dynamically based on filter state
  const computedStats = useMemo(() => {
    let baseDepts = departments;
    let baseMachines = machines;
    let baseOps1 = opsProdutividade;
    let baseOps2 = opsRefugo;

    if (activeFilter) {
      if (activeFilter.type === 'department') {
        const dept = departments.find(d => d.id === activeFilter.id);
        if (dept) {
          baseDepts = [dept];
          baseMachines = machines.filter(m => m.departmentId === dept.id);
          baseOps1 = opsProdutividade.filter(op => op.departmentName.toLowerCase().includes(dept.name.toLowerCase().split(' ')[0].toLowerCase()));
          baseOps2 = opsRefugo.filter(op => op.departmentName.toLowerCase().includes(dept.name.toLowerCase().split(' ')[0].toLowerCase()));
        }
      } else {
        const machine = machines.find(m => m.id === activeFilter.id);
        if (machine) {
          baseMachines = [machine];
          baseDepts = departments.filter(d => d.id === machine.departmentId);
          baseOps1 = opsProdutividade.filter(op => op.machineName.toUpperCase() === machine.name.toUpperCase());
          baseOps2 = opsRefugo.filter(op => op.machineName.toUpperCase() === machine.name.toUpperCase());
        }
      }
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      // Match machines or depts
      baseDepts = baseDepts.filter(d => d.name.toLowerCase().includes(q));
      baseMachines = baseMachines.filter(m => m.name.toLowerCase().includes(q));
    }

    // Accumulating totals
    const production = baseDepts.reduce((acc, curr) => acc + curr.production, 0);
    const refuse = baseDepts.reduce((acc, curr) => acc + curr.refuse, 0);
    const total = production + refuse;
    const lossPercentage = total > 0 ? (refuse / total) * 100 : 0;

    return {
      production,
      refuse,
      total,
      lossPercentage,
      departments: baseDepts,
      machines: baseMachines,
      opsProductive: baseOps1,
      opsRefuse: baseOps2
    };
  }, [activeFilter, searchQuery, departments, machines, opsProdutividade, opsRefugo]);

  // Compute stats dynamically for yearly accumulated data based on filter state
  const computedAccumulatedStats = useMemo(() => {
    let baseDepts = accumulatedDepts;
    let baseMachines = accumulatedMachines;
    let baseOps1 = accumulatedOpsProdutividade;
    let baseOps2 = accumulatedOpsRefugo;

    if (activeFilter) {
      if (activeFilter.type === 'department') {
        const dept = accumulatedDepts.find(d => d.id === activeFilter.id);
        if (dept) {
          baseDepts = [dept];
          baseMachines = accumulatedMachines.filter(m => m.departmentId === dept.id);
          baseOps1 = accumulatedOpsProdutividade.filter(op => op.departmentName.toLowerCase().includes(dept.name.toLowerCase().split(' ')[0].toLowerCase()));
          baseOps2 = accumulatedOpsRefugo.filter(op => op.departmentName.toLowerCase().includes(dept.name.toLowerCase().split(' ')[0].toLowerCase()));
        }
      } else {
        const machine = accumulatedMachines.find(m => m.id === activeFilter.id);
        if (machine) {
          baseMachines = [machine];
          baseDepts = accumulatedDepts.filter(d => d.id === machine.departmentId);
          baseOps1 = accumulatedOpsProdutividade.filter(op => op.machineName.toUpperCase() === machine.name.toUpperCase());
          baseOps2 = accumulatedOpsRefugo.filter(op => op.machineName.toUpperCase() === machine.name.toUpperCase());
        }
      }
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      baseDepts = baseDepts.filter(d => d.name.toLowerCase().includes(q));
      baseMachines = baseMachines.filter(m => m.name.toLowerCase().includes(q));
    }

    const production = baseDepts.reduce((acc, curr) => acc + curr.production, 0);
    const refuse = baseDepts.reduce((acc, curr) => acc + curr.refuse, 0);
    const total = production + refuse;
    const lossPercentage = total > 0 ? (refuse / total) * 100 : 0;

    return {
      production,
      refuse,
      total,
      lossPercentage,
      departments: baseDepts,
      machines: baseMachines,
      opsProductive: baseOps1,
      opsRefuse: baseOps2
    };
  }, [activeFilter, searchQuery, accumulatedDepts, accumulatedMachines, accumulatedOpsProdutividade, accumulatedOpsRefugo]);

  // Heurística síncrona instantânea de backup para o Acumulado
  const heuristicAccumulatedInsights = useMemo<InsightItem[]>(() => {
    const list: InsightItem[] = [];
    const activeMachines = accumulatedMachines.filter(m => m.production > 0 || m.total > 0);
    const topProducers = [...activeMachines].sort((a, b) => b.production - a.production);
    const highestLossMachines = [...activeMachines].sort((a, b) => b.lossPercentage - a.lossPercentage);
    const mostStopped = [...activeMachines].sort((a, b) => b.stoppedTimeHours - a.stopsCount);

    if (topProducers.length > 0) {
      const topMac = topProducers[0];
      list.push({
        id: "dyn_accum_pos_volume",
        type: "positive",
        text: `${topMac.name} é o pilar produtivo do ano ${selectedYear}, acumulando ${Math.round(topMac.production).toLocaleString('pt-BR')} kg de líquido conforme processado.`,
        targetId: topMac.id,
        targetType: "machine"
      });
    }

    const efficientMachines = [...activeMachines]
      .filter(m => m.lossPercentage < 3 && m.production > 500)
      .sort((a, b) => a.lossPercentage - b.lossPercentage);
    
    if (efficientMachines.length > 0) {
      const effMac = efficientMachines[0];
      list.push({
        id: "dyn_accum_pos_efficiency",
        type: "positive",
        text: `Nível de aproveitamento anual de excelência em ${effMac.name}, com perdas restritas a apenas ${effMac.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%.`,
        targetId: effMac.id,
        targetType: "machine"
      });
    }

    const lowestLossDept = [...accumulatedDepts]
      .filter(d => d.production > 0)
      .sort((a, b) => a.lossPercentage - b.lossPercentage)[0];
    if (lowestLossDept) {
      list.push({
        id: "dyn_accum_pos_dept_low",
        type: "positive",
        text: `Maior eficiência operacional consolidada no setor de ${lowestLossDept.name}, apontando índice de perdas anual de apenas ${lowestLossDept.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%.`,
        targetId: lowestLossDept.id,
        targetType: "department"
      });
    }

    if (highestLossMachines.length > 0) {
      const badMac = highestLossMachines[0];
      if (badMac.lossPercentage > 3) {
        list.push({
          id: "dyn_accum_att_loss",
          type: "attention",
          text: `Gargalo Anual Crítico: o ativo ${badMac.name} estourou as metas de perda anual, com taxa de refugo consolidada em ${badMac.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% (${Math.round(badMac.refuse).toLocaleString('pt-BR')} kg de refugo).`,
          targetId: badMac.id,
          targetType: "machine"
        });
      }
    }

    const activeMostStopped = mostStopped.filter(m => m.stoppedTimeHours > 0 || m.stopsCount > 0);
    if (activeMostStopped.length > 0) {
      const stoppedMac = activeMostStopped[0];
      list.push({
        id: "dyn_accum_att_stops",
        type: "attention",
        text: `Indisponibilidade Acumulada: ${stoppedMac.name} acumulou ${Math.round(stoppedMac.stoppedTimeHours).toLocaleString('pt-BR')}h inativo no ano ${selectedYear}, decorrente de ${stoppedMac.stopsCount} ocorrências registradas.`,
        targetId: stoppedMac.id,
        targetType: "machine"
      });
    }

    return list;
  }, [accumulatedDepts, accumulatedMachines, selectedYear]);

  // Efeito secundário para puxar insights da Inteligência Artificial em base anual acumulada
  useEffect(() => {
    if (accumulatedDepts.length === 0 || accumulatedMachines.length === 0) {
      setAccumulatedInsights(heuristicAccumulatedInsights);
      setAccumulatedAiSource('heuristic');
      return;
    }

    const cacheKey = JSON.stringify({
      year: selectedYear,
      depts: accumulatedDepts.map(d => d.id + d.production + d.refuse),
      machs: accumulatedMachines.map(m => m.id + m.production + m.refuse)
    });

    if (clientGeneralInsightsCache.has(cacheKey)) {
      setAccumulatedInsights(clientGeneralInsightsCache.get(cacheKey)!);
      setAccumulatedAiSource('gemini');
      return;
    }

    setAccumulatedInsights(heuristicAccumulatedInsights);
    setAccumulatedAiSource('heuristic');

    setIsAccumulatedGeneratingAI(true);
    fetch('/api/ai-insights', {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ departments: accumulatedDepts, machines: accumulatedMachines })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Falha HTTP");
        return res.json();
      })
      .then((data) => {
        if (data && data.success && data.insights && data.insights.length > 0) {
          setAccumulatedInsights(data.insights);
          const source = data.ai_generated ? 'gemini' : 'heuristic';
          setAccumulatedAiSource(source);
          setAccumulatedQuotaExceeded(!!data.quotaExceeded);
          if (data.ai_generated) {
            clientGeneralInsightsCache.set(cacheKey, data.insights);
          }
        }
      })
      .catch((err) => {
        console.warn("Falha ao carregar insights de IA generativa anual (Gemini), mantendo heurística local gratuita:", err);
        setAccumulatedAiSource('heuristic');
      })
      .finally(() => {
        setIsAccumulatedGeneratingAI(false);
      });
  }, [accumulatedDepts, accumulatedMachines, selectedYear, heuristicAccumulatedInsights]);

  // Heurística síncrona instantânea de backup para carregar em 0ms
  const heuristicInsights = useMemo<InsightItem[]>(() => {
    const list: InsightItem[] = [];

    // Filtra apenas ativos em operação real
    const activeMachines = machines.filter(m => m.production > 0 || m.total > 0);
    const topProducers = [...activeMachines].sort((a, b) => b.production - a.production);
    const highestLossMachines = [...activeMachines].sort((a, b) => b.lossPercentage - a.lossPercentage);
    const mostStopped = [...activeMachines].sort((a, b) => b.stoppedTimeHours - a.stoppedTimeHours);

    // --- DESTAQUE POSITIVO 1: Líder em Volume ---
    if (topProducers.length > 0) {
      const topMac = topProducers[0];
      list.push({
        id: "dyn_pos_volume",
        type: "positive",
        text: `${topMac.name} é o maior destaque produtivo do período, gerando ${topMac.production.toLocaleString('pt-BR')} kg de líquido conforme processado com sucesso.`,
        targetId: topMac.id,
        targetType: "machine"
      });
    }

    // --- DESTAQUE POSITIVO 2: Alta Eficiência — Perda abaixo de 3.0% ---
    const efficientMachines = [...activeMachines]
      .filter(m => m.lossPercentage < 3 && m.production > 500)
      .sort((a, b) => a.lossPercentage - b.lossPercentage);
    
    if (efficientMachines.length > 0) {
      const effMac = efficientMachines[0];
      list.push({
        id: "dyn_pos_efficiency",
        type: "positive",
        text: `Excelente taxa de aproveitamento em ${effMac.name}: perdas restritas a apenas ${effMac.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% do volume processado.`,
        targetId: effMac.id,
        targetType: "machine"
      });
    } else if (topProducers.length > 1) {
      const secondMac = topProducers[1];
      list.push({
        id: "dyn_pos_second_volume",
        type: "positive",
        text: `${secondMac.name} demonstra estabilidade operacional contínua, com ${secondMac.production.toLocaleString('pt-BR')} kg gerados com sucesso.`,
        targetId: secondMac.id,
        targetType: "machine"
      });
    }

    // --- DESTAQUE POSITIVO 3: Setores de Baixa Perda ---
    const zeroLossDept = departments.find(d => d.lossPercentage === 0 && d.production > 0);
    if (zeroLossDept) {
      list.push({
        id: "dyn_pos_dept",
        type: "positive",
        text: `Foco em Desperdício Zero: O setor ${zeroLossDept.name} operou com 100% de aproveitamento do peso bruto abastecido.`,
        targetId: zeroLossDept.id,
        targetType: "department"
      });
    } else {
      const lowestLossDept = [...departments]
        .filter(d => d.production > 0)
        .sort((a, b) => a.lossPercentage - b.lossPercentage)[0];
      if (lowestLossDept) {
        list.push({
          id: "dyn_pos_dept_low",
          type: "positive",
          text: `Rendimento corporativo ideal demonstrado em ${lowestLossDept.name}, com índice consolidado de perdas em ${lowestLossDept.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%.`,
          targetId: lowestLossDept.id,
          targetType: "department"
        });
      }
    }

    // --- PONTO DE ATENÇÃO 1: Ativo com maior taxa de refugo ---
    if (highestLossMachines.length > 0) {
      const badMac = highestLossMachines[0];
      if (badMac.lossPercentage > 3) {
        list.push({
          id: "dyn_att_loss",
          type: "attention",
          text: `Gargalo Crítico: ${badMac.name} ultrapassou os parâmetros aceitáveis, registrando taxa de refugo de ${badMac.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% (${badMac.refuse.toLocaleString('pt-BR')} kg perdidos).`,
          targetId: badMac.id,
          targetType: "machine"
        });
      } else {
        list.push({
          id: "dyn_att_loss_low",
          type: "attention",
          text: `Apesar de todas as máquinas operarem dentro da meta de 3%, o ativo ${badMac.name} apontou a maior perda proporcional (${badMac.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%).`,
          targetId: badMac.id,
          targetType: "machine"
        });
      }
    }

    // --- PONTO DE ATENÇÃO 2: Ativos Parados / Stops ---
    const activeMostStopped = mostStopped.filter(m => m.stoppedTimeHours > 0 || m.stopsCount > 0);
    if (activeMostStopped.length > 0) {
      const stoppedMac = activeMostStopped[0];
      list.push({
        id: "dyn_att_stops",
        type: "attention",
        text: `Indisponibilidade Operacional: ${stoppedMac.name} registrou ${stoppedMac.stoppedTimeHours.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}h inativo no período, totalizando ${stoppedMac.stopsCount} paradas de processo.`,
        targetId: stoppedMac.id,
        targetType: "machine"
      });
    }

    // --- PONTO DE ATENÇÃO 3: Limite de Perda por Departamento ---
    const highLossDepts = departments
      .filter(d => d.lossPercentage > 3)
      .sort((a, b) => b.lossPercentage - a.lossPercentage);
    
    if (highLossDepts.length > 0) {
      const badDept = highLossDepts[0];
      list.push({
        id: "dyn_att_dept",
        type: "attention",
        text: `O setor ${badDept.name} estourou o teto tolerado, consolidando uma perda alarmante de ${badDept.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% nos apontamentos.`,
        targetId: badDept.id,
        targetType: "department"
      });
    } else {
      const highestLossDept = [...departments]
        .filter(d => d.production > 0)
        .sort((a,b) => b.lossPercentage - a.lossPercentage)[0];
      if (highestLossDept) {
        list.push({
          id: "dyn_att_dept_low",
          type: "attention",
          text: `Sinal preventivo: acompanhar performance de refugos no setor ${highestLossDept.name}, que lidera de forma de perdas internas com ${highestLossDept.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%.`,
          targetId: highestLossDept.id,
          targetType: "department"
        });
      }
    }

    return list;
  }, [departments, machines]);

  // Efeito secundário para puxar insights da Inteligência Artificial de forma generativa
  useEffect(() => {
    if (departments.length === 0 || machines.length === 0) {
      setInsights(heuristicInsights);
      setAiSource('heuristic');
      return;
    }

    const cacheKey = JSON.stringify({
      depts: departments.map(d => d.id + d.production + d.refuse),
      machs: machines.map(m => m.id + m.production + m.refuse)
    });

    if (clientGeneralInsightsCache.has(cacheKey)) {
      setInsights(clientGeneralInsightsCache.get(cacheKey)!);
      setAiSource('gemini');
      return;
    }

    // Carrega a heurística instantaneamente como fallback / inicial enquanto a IA carrega
    setInsights(heuristicInsights);
    setAiSource('heuristic');

    setIsGeneratingAI(true);
    fetch('/api/ai-insights', {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ departments, machines })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Falha HTTP");
        return res.json();
      })
      .then((data) => {
        if (data && data.success && data.insights && data.insights.length > 0) {
          setInsights(data.insights);
          const source = data.ai_generated ? 'gemini' : 'heuristic';
          setAiSource(source);
          setQuotaExceeded(!!data.quotaExceeded);
          if (data.ai_generated) {
            clientGeneralInsightsCache.set(cacheKey, data.insights);
          }
        }
      })
      .catch((err) => {
        console.warn("Falha ao carregar insights de IA generativa (Gemini), mantendo heurística local gratuita:", err);
        setAiSource('heuristic');
      })
      .finally(() => {
        setIsGeneratingAI(false);
      });
  }, [departments, machines, heuristicInsights]);

  // Handle department row selection
  const handleSelectDepartment = (deptId: string) => {
    if (activeFilter?.type === 'department' && activeFilter.id === deptId) {
      setActiveFilter(null); // click again to clear
    } else {
      setActiveFilter({ type: 'department', id: deptId });
    }
  };

  // Handle machine row selection
  const handleSelectMachine = (machId: string) => {
    if (activeFilter?.type === 'machine' && activeFilter.id === machId) {
      setActiveFilter(null); // click again to clear
    } else {
      setActiveFilter({ type: 'machine', id: machId });
    }
  };

  const handleSelectInsightTarget = (type: 'machine' | 'department', id: string) => {
    setActiveFilter({ type, id });
  };

  // Export spreadsheet visual effect & real data download handler
  const handleExportData = () => {
    setIsExporting(true);
    setTimeout(() => {
      try {
        // UTF-8 BOM so Excel opens accents correctly
        const BOM = "\uFEFF";
        let csvContent = "";
        
        // Header
        csvContent += "RELATÓRIO DE BUSINESS INTELLIGENCE - FERROSIDER\n";
        csvContent += `Período de Consulta de Amostrador;${startDate === endDate ? startDate : `De ${startDate} até ${endDate}`}\n\n`;
        
        // --- RESUMO GERAL ---
        csvContent += "--- RESUMO GERAL ---\n";
        csvContent += "Produção Líquida (kg);Refugo (kg);Total Produzido (kg);Perda (%)\n";
        csvContent += `${computedStats.production};${computedStats.refuse};${computedStats.total};${computedStats.lossPercentage.toFixed(2).replace('.', ',')}%\n\n`;
        
        // --- SETORES (DEPARTAMENTOS) ---
        csvContent += "--- PRODUÇÃO POR SETOR ---\n";
        csvContent += "ID;Setor;Produção Líquida (kg);Refugo (kg);Total (kg);Perda (%)\n";
        computedStats.departments.forEach(d => {
          csvContent += `"${d.id}";"${d.name.replace(/"/g, '""')}";${d.production};${d.refuse};${d.total};${d.lossPercentage.toFixed(2).replace('.', ',')}%\n`;
        });
        csvContent += "\n";
        
        // --- MÁQUINAS ---
        csvContent += "--- PRODUÇÃO POR MÁQUINA ---\n";
        csvContent += "ID;Máquina;ID Setor;Produção Líquida (kg);Refugo (kg);Total (kg);Perda (%);Tempo Parado (h);Tempo Trabalhado (h);Qtd Paradas\n";
        computedStats.machines.forEach(m => {
          csvContent += `"${m.id}";"${m.name.replace(/"/g, '""')}";"${m.departmentId}";${m.production};${m.refuse};${m.total};${m.lossPercentage.toFixed(2).replace('.', ',')}%;${m.stoppedTimeHours.toFixed(2).replace('.', ',')};${m.workedTimeHours.toFixed(2).replace('.', ',')};${m.stopsCount}\n`;
        });
        csvContent += "\n";

        // --- ORDENS DE PRODUÇÃO (OPs) ---
        csvContent += "--- ORDENS DE PRODUÇÃO (OPs) ---\n";
        csvContent += "Número OP;Máquina;Setor;Produção Líquida (kg);Refugo (kg);Total (kg);Perda (%);Data\n";
        computedStats.opsProductive.forEach(op => {
          csvContent += `"${op.opNumber}";"${op.machineName.replace(/"/g, '""')}";"${op.departmentName.replace(/"/g, '""')}";${op.production};${op.refuse};${op.total};${op.lossPercentage.toFixed(2).replace('.', ',')}%;"${op.date}"\n`;
        });
        computedStats.opsRefuse.forEach(op => {
          // to avoid duplicate listings if an OP is already listed, or just export both lists
          csvContent += `"${op.opNumber} (Alta Perda)";"${op.machineName.replace(/"/g, '""')}";"${op.departmentName.replace(/"/g, '""')}";${op.production};${op.refuse};${op.total};${op.lossPercentage.toFixed(2).replace('.', ',')}%;"${op.date}"\n`;
        });
        csvContent += "\n";

        // --- MOTIVOS DE PARADA ---
        if (stopsMotive && stopsMotive.length > 0) {
          csvContent += "--- HISTÓRICO E DETALHAMENTO DE PARADAS ---\n";
          csvContent += "Máquina;Motivo da Parada;Duração (h);Ocorrências\n";
          stopsMotive.forEach(s => {
            csvContent += `"${s.machine.replace(/"/g, '""')}";"${s.motive.replace(/"/g, '""')}";${s.durationHours.toFixed(2).replace('.', ',')};${s.occurrences}\n`;
          });
          csvContent += "\n";
        }
        
        // Create download link element and trigger physical browser download
        const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `relatorio_bi_ferrosider_${startDate === endDate ? startDate : `${startDate}_a_${endDate}`}.csv`);
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        setIsExporting(false);
        setExportSuccess(true);
        setTimeout(() => setExportSuccess(false), 3000);
      } catch (error) {
        console.error("Erro ao exportar dados:", error);
        setIsExporting(false);
      }
    }, 1000);
  };

  // Sorting handlers
  const sortedDepartments = useMemo(() => {
    const list = [...computedStats.departments];
    list.sort((a, b) => {
      let aVal = a[deptSortField];
      let bVal = b[deptSortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return deptSortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return deptSortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });
    return list;
  }, [computedStats.departments, deptSortField, deptSortAsc]);

  const sortedMachines = useMemo(() => {
    const list = [...computedStats.machines];
    list.sort((a, b) => {
      let aVal = a[machSortField];
      let bVal = b[machSortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return machSortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return machSortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });
    return list;
  }, [computedStats.machines, machSortField, machSortAsc]);

  const sortedAccumulatedDepts = useMemo(() => {
    const list = [...computedAccumulatedStats.departments];
    list.sort((a, b) => {
      let aVal = a[deptSortField];
      let bVal = b[deptSortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return deptSortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return deptSortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });
    return list;
  }, [computedAccumulatedStats.departments, deptSortField, deptSortAsc]);

  const sortedAccumulatedMachines = useMemo(() => {
    const list = [...computedAccumulatedStats.machines];
    list.sort((a, b) => {
      let aVal = a[machSortField];
      let bVal = b[machSortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return machSortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return machSortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });
    return list;
  }, [computedAccumulatedStats.machines, machSortField, machSortAsc]);



  const requestDeptSort = (field: keyof DepartmentData | 'name') => {
    if (deptSortField === field) {
      setDeptSortAsc(!deptSortAsc);
    } else {
      setDeptSortField(field);
      setDeptSortAsc(false);
    }
  };

  const requestMachSort = (field: keyof MachineData | 'name') => {
    if (machSortField === field) {
      setMachSortAsc(!machSortAsc);
    } else {
      setMachSortField(field);
      setMachSortAsc(false);
    }
  };

  const currentStats = activeTab === 'accumulated' ? computedAccumulatedStats : computedStats;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col antialiased">
      {/* Top Banner decoration */}
      <div className="h-1 bg-gradient-to-r from-slate-900 via-sky-600 to-rose-500 w-full shrink-0" />

      {/* Main Header Container */}
      <header className="bg-white border-b border-slate-100 shadow-sm sticky top-0 z-30 px-4 md:px-8 py-4 transition-all duration-300">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Brand Logo & Core Meta */}
          <div className="flex items-center gap-3">
            {/* Custom SVG Ferrosider Logo */}
            <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center text-white shrink-0 shadow-inner">
              <svg viewBox="0 0 100 100" className="w-8 h-8 fill-current text-sky-400">
                <path d="M15 25 h70 v10 H15 z M15 45 h45 v10 H15 z M15 65 h60 v10 H15 z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-600 font-display">BI Corporativo</span>
                <span className="bg-sky-50 text-sky-700 text-[9px] font-black uppercase px-1.5 py-0.5 rounded border border-sky-100">Atualizado</span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight font-display flex items-center gap-2">
                Produtividade vs Perdas
                <span className="text-slate-400 font-light text-base hidden sm:inline">Ferrosider Group</span>
              </h1>
            </div>
          </div>

          {/* Quick Info & Reference Indicators */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 text-xs font-medium text-slate-600">
            {activeTab === 'accumulated' ? (
              <div className="bg-slate-55 border border-slate-100 px-3 py-2 rounded-lg flex items-center gap-2 shadow-sm">
                <Calendar className="w-4 h-4 text-rose-500 font-sans" />
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold uppercase">Ano de Consulta</span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                    className="bg-transparent font-bold text-slate-800 outline-none border-none p-0 cursor-pointer text-xs"
                  >
                    <option value={2026}>2026</option>
                    <option value={2025}>2025</option>
                    <option value={2024}>2024</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-100 px-3 py-2 rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-sky-500 shrink-0" />
                  <div>
                    <span className="text-[9px] leading-none text-slate-400 block font-semibold uppercase">De:</span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="bg-transparent font-bold text-slate-800 outline-none border-none p-0 cursor-pointer text-xs"
                    />
                  </div>
                </div>
                <div className="w-px h-5 bg-slate-200 hidden sm:block" />
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-sky-500 shrink-0" />
                  <div>
                    <span className="text-[9px] leading-none text-slate-400 block font-semibold uppercase">Até:</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="bg-transparent font-bold text-slate-800 outline-none border-none p-0 cursor-pointer text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* PostgreSQL Connection status indicator badge */}
            <div className={`border px-3 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-all ${
              dbStatus?.connected && dbSource === 'database'
                ? 'bg-emerald-50 border-emerald-205 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              <Database className={`w-4 h-4 ${
                dbStatus?.connected && dbSource === 'database' ? 'text-emerald-600 animate-pulse' : 'text-amber-500'
              }`} />
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold uppercase">Canal de Dados</span>
                <div className="flex items-center gap-1 font-bold">
                  <span>
                    {dbStatus?.connected && dbSource === 'database' ? 'PostgreSQL Ativo' : 'Cache / Offline'}
                  </span>
                  {isLoading && <RefreshCw className="w-3 h-3 animate-spin text-slate-500" />}
                </div>
              </div>
            </div>

            {/* Quick Export Data button with interactive loader */}
            <button
              onClick={handleExportData}
              disabled={isExporting}
              className={`flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg font-semibold shadow-sm transition-all text-xs border ${
                exportSuccess
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 active:scale-95'
              }`}
            >
              {isExporting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-slate-400 border-t-slate-800 rounded-full animate-spin" />
                  Exportando...
                </>
              ) : exportSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Pronto (CSV)!
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  Exportar BI
                </>
              )}
            </button>
          </div>
        </div>

        {/* Global Filter Bar / Active feedback */}
        <div className="max-w-7xl mx-auto mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          {/* Main search and tab navigation */}
          <div className="flex bg-slate-100 p-1 rounded-xl w-full sm:w-auto overflow-x-auto whitespace-nowrap scrollbar-none">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Visão de Planilha
            </button>
            <button
              onClick={() => setActiveTab('accumulated')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all ${
                activeTab === 'accumulated'
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Acumulado do Ano
            </button>
            <button
              onClick={() => setActiveTab('charts')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all ${
                activeTab === 'charts'
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Gráficos Interativos
            </button>
            <button
              onClick={() => setActiveTab('simulation')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all ${
                activeTab === 'simulation'
                  ? 'bg-white text-slate-800 shadow-sm animate-pulse-once'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Simulador & Otimização
            </button>
            <button
              onClick={() => setActiveTab('stops')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all ${
                activeTab === 'stops'
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Análise de Paradas
            </button>
          </div>

          {/* Interactive filter search and tags */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filtrar por nome..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-8 py-2 text-xs focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 absolute right-1.5 top-1/2 -translate-y-1/2 transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Drill-down breadcrumb notifier */}
        {activeFilter && (
          <div className="max-w-7xl mx-auto mt-2">
            <div className="inline-flex items-center gap-2 bg-sky-50 text-sky-850 px-2.5 py-1 rounded-lg border border-sky-200 text-xs font-semibold animate-fade-in shadow-sm">
              <Filter className="w-3.5 h-3.5 text-sky-500" />
              <span>
                Filtro Ativo: <strong className="text-sky-900 font-extrabold uppercase">{filteredEntityName}</strong> ({activeFilter.type === 'machine' ? 'Ativo/Imobilizado' : 'Setor/Departamento'})
              </span>
              <button
                onClick={() => setActiveFilter(null)}
                className="p-0.5 hover:bg-sky-100 rounded-full text-sky-600 hover:text-sky-850 transition-colors"
                title="Limpar filtro"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Page Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">

        {/* PostgreSQL Connection Notification Banners */}
        {dbStatus && !dbStatus.connected && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-start gap-3 shadow-xs"
          >
            <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Aviso de Operação Local (Modo Demonstrativo & Offline)</p>
              <p className="text-amber-800 leading-relaxed">
                {dbStatus.message} <br />
                O painel de BI continuará operando normalmente com dados pré-carregados da Ferrosider para que a navegação do sistema, gráficos-pizza, histogramas e o simulador continuem fluindo de forma ultra veloz.
              </p>
            </div>
          </motion.div>
        )}

        {conError && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-rose-50 border border-rose-100 rounded-xl p-4 text-xs text-rose-900 flex items-start gap-4 shadow-xs"
          >
            <Info className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Atenção ao buscar dados das OPs</p>
              <p className="text-rose-800 leading-relaxed">
                {conError} <br />
                Para consultar datas com faturamento e movimento oficial no banco, utilize <code className="bg-slate-100 text-slate-800 px-1 py-0.5 rounded font-mono">2026-05-21</code> como parâmetro de busca no calendário.
              </p>
            </div>
          </motion.div>
        )}

        {/* Summary KPIs Row */}
        <section id="metric-cards-row" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            id="metric_prod_total"
            title="PRODUÇÃO TOTAL"
            value={formatValKg(currentStats.production)}
            unit="kg"
            icon={Factory}
            iconColor="text-blue-800"
            subValue="Volume líquido final"
            isPositiveTrend
          />
          <MetricCard
            id="metric_refugo_total"
            title="REFUGO TOTAL"
            value={formatValKg(currentStats.refuse)}
            unit="kg"
            icon={Trash2}
            iconColor="text-red-700"
            borderColor="border-rose-100"
            subValue="Perda por aparas"
            isNegativeTrend
          />
          <MetricCard
            id="metric_total_processado"
            title="TOTAL PROCESSADO"
            value={formatValKg(currentStats.total)}
            unit="kg"
            icon={Cog}
            iconColor="text-blue-700"
            subValue="Matéria-prima abastecida"
          />
          <MetricCard
            id="metric_perda_geral"
            title="% PERDA GERAL"
            value={formatPercent(currentStats.lossPercentage)}
            icon={TrendingDown}
            iconColor={currentStats.lossPercentage > 3 ? "text-red-700" : "text-emerald-600"}
            borderColor={currentStats.lossPercentage > 3 ? "border-rose-200" : "border-emerald-250"}
            subValue={currentStats.lossPercentage > 3 ? "Excede limite tolerância" : "Dentro da meta (< 3,0%)"}
            isNegativeTrend={currentStats.lossPercentage > 3}
            isPositiveTrend={currentStats.lossPercentage <= 3}
          />
        </section>

        {/* Dynamic Tab Rendering switcher */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-fade-in">

            {/* Central Tables Content Module (Side by Side) */}
            <div id="central-view-tables" className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Table A: Produção por Departamento */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl border border-slate-100 shadow-sm flex flex-col"
              >
                <div className="px-5 py-4 border-b border-slate-150 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans flex items-center gap-1.5 flex-wrap">
                      <Building2 className="w-4 h-4 text-slate-500" />
                      Produção por Departamento
                    </h3>
                    <p className="text-[10px] text-slate-400">Clique em qualquer setor para focar e filtrar todo o painel</p>
                  </div>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">
                    {sortedDepartments.length} setores
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider font-sans border-b border-slate-100">
                        <th className="py-3 px-4 cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('name')}>
                          <div className="flex items-center gap-1">
                            DEPARTAMENTO <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                        <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('production')}>
                          <div className="flex items-center gap-1 justify-end">
                            PRODUÇÃO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                        <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('refuse')}>
                          <div className="flex items-center gap-1 justify-end">
                            REFUGO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                        <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('total')}>
                          <div className="flex items-center gap-1 justify-end">
                            TOTAL PROCESSADO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                        <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('lossPercentage')}>
                          <div className="flex items-center gap-1 justify-end">
                            % PERDA <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedDepartments.map((dept) => {
                        const isSelected = activeFilter?.type === 'department' && activeFilter.id === dept.id;
                        return (
                          <tr
                            key={dept.id}
                            onClick={() => handleSelectDepartment(dept.id)}
                            className={`group border-b border-slate-50 hover:bg-sky-50/25 cursor-pointer transition-colors duration-150 ${
                              isSelected ? 'bg-sky-50/90' : ''
                            }`}
                          >
                            <td className="py-2.5 px-4 animate-fade-in">
                              <span className={`text-xs font-bold transition-colors ${
                                isSelected ? 'text-sky-800' : 'text-slate-700 group-hover:text-sky-600'
                              }`}>
                                {dept.name}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-700 text-xs">
                              {formatValKg(dept.production)}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono text-slate-600 text-xs">
                              {formatValKg(dept.refuse)}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono text-slate-600 text-xs">
                              {formatValKg(dept.total)}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold ${
                                dept.lossPercentage > 3 
                                  ? 'bg-rose-100 text-rose-800' 
                                  : dept.lossPercentage === 0 
                                  ? 'bg-emerald-100 text-emerald-800' 
                                  : 'bg-slate-100 text-slate-700'
                              }`}>
                                {dept.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}

                      {/* Total Geral de Fechamento */}
                      <tr className="bg-slate-900 text-white text-xs font-bold leading-normal border-t-2 border-slate-800">
                        <td className="py-3 px-4 font-extrabold tracking-wide">TOTAL GERAL</td>
                        <td className="py-3 px-4 text-right font-mono font-black text-white">
                          {formatValKg(computedStats.departments.reduce((acc, curr) => acc + curr.production, 0))}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-300 border-l border-slate-800/10">
                          {formatValKg(computedStats.departments.reduce((acc, curr) => acc + curr.refuse, 0))}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-300">
                          {formatValKg(computedStats.departments.reduce((acc, curr) => acc + curr.total, 0))}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className="font-mono bg-rose-600 px-2 py-0.5 rounded text-white font-extrabold">
                            {((computedStats.departments.reduce((acc, curr) => acc + curr.refuse, 0) / (computedStats.departments.reduce((acc, curr) => acc + curr.total, 0) || 1)) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </motion.div>

              {/* Table B: Produção por Máquina */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-xl border border-slate-100 shadow-sm flex flex-col"
              >
                <div className="px-5 py-4 border-b border-slate-150 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans flex items-center gap-1.5 flex-wrap">
                      <Cpu className="w-4 h-4 text-slate-500" />
                      Produção por Máquina / Ativo
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      {activeFilter?.type === 'department' ? (
                        <span className="flex items-center gap-1 flex-wrap">
                          Filtrado por setor: <strong className="text-sky-600 font-bold uppercase">{computedStats.departments.find(d => d.id === activeFilter.id)?.name}</strong>
                        </span>
                      ) : (
                        "Selecione uma máquina para verificar detalhes de acúmulo no período"
                      )}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">
                    {sortedMachines.length} ativas
                  </span>
                </div>

                <div className="overflow-y-auto max-h-[380px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider font-sans border-b border-slate-100 sticky top-0">
                        <th className="py-3 px-4 cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('name')}>
                          <div className="flex items-center gap-1">
                            MÁQUINA <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                        <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('production')}>
                          <div className="flex items-center gap-1 justify-end">
                            PRODUÇÃO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                        <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('refuse')}>
                          <div className="flex items-center gap-1 justify-end">
                            REFUGO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                        <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('total')}>
                          <div className="flex items-center gap-1 justify-end">
                            TOTAL (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                        <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('lossPercentage')}>
                          <div className="flex items-center gap-1 justify-end">
                            % PERDA <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedMachines.map((mach) => {
                        const isSelected = activeFilter?.type === 'machine' && activeFilter.id === mach.id;
                        return (
                          <tr
                            key={mach.id}
                            onClick={() => handleSelectMachine(mach.id)}
                            className={`group border-b border-slate-50 hover:bg-sky-50/25 cursor-pointer transition-colors duration-150 ${
                              isSelected ? 'bg-sky-50/90' : ''
                            }`}
                          >
                            <td className="py-2 px-4">
                              <span className={`text-xs font-bold transition-colors ${
                                isSelected ? 'text-sky-800' : 'text-slate-700 group-hover:text-sky-600'
                              }`}>
                                {mach.name}
                              </span>
                              {mach.stopsCount > 0 && (
                                <span className="text-[8px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.2 ml-2 rounded border border-amber-200">
                                  {mach.stopsCount} paradas
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-4 text-right font-mono font-bold text-slate-700 text-[11px]">
                              {formatValKg(mach.production)}
                            </td>
                            <td className="py-2 px-4 text-right font-mono text-slate-600 text-[11px]">
                              {formatValKg(mach.refuse)}
                            </td>
                            <td className="py-2 px-4 text-right font-mono text-slate-600 text-[11px]">
                              {formatValKg(mach.total)}
                            </td>
                            <td className="py-2 px-4 text-right">
                              <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono font-bold ${
                                mach.lossPercentage > 3 
                                  ? 'bg-rose-100 text-rose-800' 
                                  : mach.lossPercentage === 0 
                                  ? 'bg-emerald-100 text-emerald-800' 
                                  : 'bg-slate-100 text-slate-700'
                              }`}>
                                {mach.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}

                      {/* Total Geral de Fechamento de Máquinas */}
                      <tr className="bg-slate-900 text-white text-[11px] font-bold border-t border-slate-800 sticky bottom-0">
                        <td className="py-2.5 px-4 font-black">TOTALIZADO</td>
                        <td className="py-2.5 px-4 text-right font-mono text-white">
                          {formatValKg(computedStats.machines.reduce((acc, curr) => acc + curr.production, 0))}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-300 border-l border-slate-800/15">
                          {formatValKg(computedStats.machines.reduce((acc, curr) => acc + curr.refuse, 0))}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-300">
                          {formatValKg(computedStats.machines.reduce((acc, curr) => acc + curr.total, 0))}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <span className="font-mono bg-rose-600 px-1.5 py-0.2 rounded text-white text-[10px] font-extrabold">
                            {((computedStats.machines.reduce((acc, curr) => acc + curr.refuse, 0) / (computedStats.machines.reduce((acc, curr) => acc + curr.total, 0) || 1)) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </div>

            {/* Destaques e Insights Section */}
            <InsightsPanel
              insights={insights}
              onSelectTarget={handleSelectInsightTarget}
              activeFilter={activeFilter}
              isGeneratingAI={isGeneratingAI}
              aiSource={aiSource}
              quotaExceeded={quotaExceeded}
            />

            {/* Top 10 lists of OPs */}
            <OPLists
              topProductiveOps={computedStats.opsProductive}
              topRefuseOps={computedStats.opsRefuse}
              onSelectOp={(op) => setSelectedOp(op)}
              selectedOpNumber={selectedOp?.opNumber}
            />
          </div>
        )}

        {activeTab === 'accumulated' && (
          <div className="space-y-6 animate-fade-in">
            {isAccumulatedLoading ? (
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-12 flex flex-col items-center justify-center gap-4">
                <RefreshCw className="w-8 h-8 animate-spin text-rose-500" />
                <p className="text-slate-500 font-medium text-sm">Carregando acumulado do ano {selectedYear}...</p>
              </div>
            ) : accumulatedError ? (
              <div className="bg-rose-50 border border-rose-100 rounded-xl p-6 text-sm text-rose-900 flex items-start gap-4 shadow-sm">
                <Info className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Erro ao obter dados acumulados</p>
                  <p className="text-rose-800 mt-1">{accumulatedError}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Gráfico de Evolução Histórica Mensal do Ano */}
                <MonthlyEvolutionChart 
                  data={accumulatedMonthlyEvolution}
                  year={selectedYear}
                />

                {/* Central Tables Content Module (Side by Side) */}
                <div id="central-accumulated-view" className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Table A: Produção por Departamento */}
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-xl border border-slate-100 shadow-sm flex flex-col"
                  >
                    <div className="px-5 py-4 border-b border-slate-150 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-slate-500" />
                          Produção por Departamento (Acumulado)
                        </h3>
                        <p className="text-[10px] text-slate-400">Clique em qualquer setor para focar todo o painel do ano {selectedYear}</p>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">
                        {sortedAccumulatedDepts.length} setores
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider font-sans border-b border-slate-100">
                            <th className="py-3 px-4 cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('name')}>
                              <div className="flex items-center gap-1">
                                DEPARTAMENTO <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                            <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('production')}>
                              <div className="flex items-center gap-1 justify-end">
                                PRODUÇÃO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                            <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('refuse')}>
                              <div className="flex items-center gap-1 justify-end">
                                REFUGO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                            <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('total')}>
                              <div className="flex items-center gap-1 justify-end">
                                TOTAL PROCESSADO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                            <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none" onClick={() => requestDeptSort('lossPercentage')}>
                              <div className="flex items-center gap-1 justify-end">
                                % PERDA <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {sortedAccumulatedDepts.map((dept) => {
                            const isSelected = activeFilter?.type === 'department' && activeFilter.id === dept.id;
                            return (
                              <tr
                                key={dept.id}
                                onClick={() => handleSelectDepartment(dept.id)}
                                className={`group border-b border-slate-50 hover:bg-sky-50/25 cursor-pointer transition-colors duration-150 ${
                                  isSelected ? 'bg-sky-50/90' : ''
                                }`}
                              >
                                <td className="py-2.5 px-4 animate-fade-in">
                                  <span className={`text-xs font-bold transition-colors ${
                                    isSelected ? 'text-sky-800' : 'text-slate-700 group-hover:text-sky-600'
                                  }`}>
                                    {dept.name}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-700 text-xs">
                                  {formatValKg(dept.production)}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono text-slate-600 text-xs">
                                  {formatValKg(dept.refuse)}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono text-slate-600 text-xs">
                                  {formatValKg(dept.total)}
                                </td>
                                <td className="py-2.5 px-4 text-right">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold ${
                                    dept.lossPercentage > 3 
                                      ? 'bg-rose-100 text-rose-800' 
                                      : dept.lossPercentage === 0 
                                      ? 'bg-emerald-100 text-emerald-800' 
                                      : 'bg-slate-100 text-slate-700'
                                  }`}>
                                    {dept.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                                  </span>
                                </td>
                              </tr>
                            );
                          })}

                          {/* Total Geral de Fechamento */}
                          <tr className="bg-slate-900 text-white text-xs font-bold leading-normal border-t-2 border-slate-800">
                            <td className="py-3 px-4 font-extrabold tracking-wide">TOTAL GERAL</td>
                            <td className="py-3 px-4 text-right font-mono font-black text-white">
                              {formatValKg(accumulatedDepts.reduce((acc, curr) => acc + curr.production, 0))}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-300 border-l border-slate-800/10">
                              {formatValKg(accumulatedDepts.reduce((acc, curr) => acc + curr.refuse, 0))}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-300">
                              {formatValKg(accumulatedDepts.reduce((acc, curr) => acc + curr.total, 0))}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className="font-mono bg-rose-600 px-2 py-0.5 rounded text-white font-extrabold">
                                {((accumulatedDepts.reduce((acc, curr) => acc + curr.refuse, 0) / (accumulatedDepts.reduce((acc, curr) => acc + curr.total, 0) || 1)) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                              </span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </motion.div>

                  {/* Table B: Produção por Máquina */}
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white rounded-xl border border-slate-100 shadow-sm flex flex-col"
                  >
                    <div className="px-5 py-4 border-b border-slate-150 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans flex items-center gap-1.5">
                          <Cpu className="w-4 h-4 text-slate-500" />
                          Produção por Máquina (Acumulado)
                        </h3>
                        <p className="text-[10px] text-slate-400">
                          {activeFilter?.type === 'department' ? (
                            <span className="flex items-center gap-1">
                              Filtrado por setor: <strong className="text-sky-600 font-bold uppercase">{accumulatedDepts.find(d => d.id === activeFilter.id)?.name}</strong>
                            </span>
                          ) : (
                            `Selecione uma máquina para verificar detalhes de acúmulo em ${selectedYear}`
                          )}
                        </p>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">
                        {sortedAccumulatedMachines.length} ativas
                      </span>
                    </div>

                    <div className="overflow-y-auto max-h-[380px]">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider font-sans border-b border-slate-100 sticky top-0">
                            <th className="py-3 px-4 cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('name')}>
                              <div className="flex items-center gap-1">
                                MÁQUINA <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                            <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('production')}>
                              <div className="flex items-center gap-1 justify-end">
                                PRODUÇÃO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                            <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('refuse')}>
                              <div className="flex items-center gap-1 justify-end">
                                REFUGO (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                            <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('total')}>
                              <div className="flex items-center gap-1 justify-end">
                                TOTAL (kg) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                            <th className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-all" onClick={() => requestMachSort('lossPercentage')}>
                              <div className="flex items-center gap-1 justify-end">
                                % PERDA <ArrowUpDown className="w-3 h-3 text-slate-400" />
                              </div>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {sortedAccumulatedMachines.map((mach) => {
                            const isSelected = activeFilter?.type === 'machine' && activeFilter.id === mach.id;
                            return (
                              <tr
                                key={mach.id}
                                onClick={() => handleSelectMachine(mach.id)}
                                className={`group border-b border-slate-50 hover:bg-sky-50/25 cursor-pointer transition-colors duration-150 ${
                                  isSelected ? 'bg-sky-50/90' : ''
                                }`}
                              >
                                <td className="py-2 px-4">
                                  <span className={`text-xs font-bold transition-colors ${
                                    isSelected ? 'text-sky-800' : 'text-slate-700 group-hover:text-sky-600'
                                  }`}>
                                    {mach.name}
                                  </span>
                                  {mach.stopsCount > 0 && (
                                    <span className="text-[8px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.2 ml-2 rounded border border-amber-200">
                                      {mach.stopsCount} paradas
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-4 text-right font-mono font-bold text-slate-700 text-[11px]">
                                  {formatValKg(mach.production)}
                                </td>
                                <td className="py-2 px-4 text-right font-mono text-slate-600 text-[11px]">
                                  {formatValKg(mach.refuse)}
                                </td>
                                <td className="py-2 px-4 text-right font-mono text-slate-600 text-[11px]">
                                  {formatValKg(mach.total)}
                                </td>
                                <td className="py-2 px-4 text-right">
                                  <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono font-bold ${
                                    mach.lossPercentage > 3 
                                      ? 'bg-rose-100 text-rose-800' 
                                      : mach.lossPercentage === 0 
                                      ? 'bg-emerald-100 text-emerald-800' 
                                      : 'bg-slate-100 text-slate-700'
                                  }`}>
                                    {mach.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                          {/* Sub-total summary block footer */}
                          <tr className="bg-slate-100 border-t border-slate-200 text-slate-800 text-[11px] font-bold">
                            <td className="py-2.5 px-4 font-bold">SUBTOTAL ATIVOS</td>
                            <td className="py-2.5 px-4 text-right font-mono">{formatValKg(computedAccumulatedStats.production)}</td>
                            <td className="py-2.5 px-4 text-right font-mono">{formatValKg(computedAccumulatedStats.refuse)}</td>
                            <td className="py-2.5 px-4 text-right font-mono">{formatValKg(computedAccumulatedStats.total)}</td>
                            <td className="py-2.5 px-4 text-right font-mono text-slate-800">
                              {computedAccumulatedStats.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                </div>

                {/* Destaques e Insights Section */}
                <InsightsPanel
                  insights={accumulatedInsights}
                  onSelectTarget={handleSelectInsightTarget}
                  activeFilter={activeFilter}
                  isGeneratingAI={isAccumulatedGeneratingAI}
                  aiSource={accumulatedAiSource}
                  quotaExceeded={accumulatedQuotaExceeded}
                />

                {/* Top 10 lists of OPs */}
                <OPLists
                  topProductiveOps={computedAccumulatedStats.opsProductive}
                  topRefuseOps={computedAccumulatedStats.opsRefuse}
                  onSelectOp={(op) => setSelectedOp(op)}
                  selectedOpNumber={selectedOp?.opNumber}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'charts' && (
          <BICharts
            departments={departments}
            machines={machines}
            onSelectDepartment={(id) => handleSelectDepartment(id)}
            onSelectMachine={(id) => handleSelectMachine(id)}
          />
        )}

        {activeTab === 'simulation' && (
          <SimulationTab
            initialMachines={machines}
            totalInitialProduction={departments.reduce((acc, curr) => acc + curr.production, 0)}
            totalInitialRefuse={departments.reduce((acc, curr) => acc + curr.refuse, 0)}
          />
        )}

        {activeTab === 'stops' && (
          <StopsMotivePanel stopsMotive={stopsMotive} />
        )}

      </main>

      {/* Modern interactive OP Details modal (Triggered on row clicks) */}
      <AnimatePresence>
        {selectedOp && (
          <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden"
            >
              <div className="bg-slate-900 px-6 py-4 flex items-center justify-between text-white">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-sky-400 bg-sky-950 font-mono px-2 py-0.5 rounded border border-sky-800/40">OP NUMÉRICA</span>
                  <h3 className="font-mono font-bold text-lg">{selectedOp.opNumber}</h3>
                </div>
                <button
                  onClick={() => setSelectedOp(null)}
                  className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Máquina / Ativo</span>
                    <strong className="text-xs font-bold text-slate-800">{selectedOp.machineName}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Departamento</span>
                    <strong className="text-xs font-bold text-slate-800">{selectedOp.departmentName}</strong>
                  </div>
                </div>

                <div className="space-y-2 border-t border-b border-slate-100 py-3">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-500">Produção Conforme:</span>
                    <span className="font-mono text-slate-800 font-bold">{formatKg(selectedOp.production)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-500">Refugo Gerado:</span>
                    <span className="font-mono text-rose-500 font-bold">{formatKg(selectedOp.refuse)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold pt-1 border-t border-dashed border-slate-100">
                    <span className="text-slate-700">Total Processado:</span>
                    <span className="font-mono text-slate-900">{formatKg(selectedOp.total)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-rose-50/50 rounded-xl p-3 border border-rose-100">
                  <div className={`p-2.5 rounded-lg text-rose-600 bg-white font-mono font-bold ${
                    selectedOp.lossPercentage > 3 ? 'text-rose-600' : 'text-slate-700'
                  }`}>
                    {selectedOp.lossPercentage}%
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-rose-800 block uppercase">Porcentagem de Desperdício</span>
                    <span className="text-xs text-rose-950 font-medium leading-tight">
                      {selectedOp.lossPercentage > 3 
                        ? 'Valor acima do limite indicado de controle de aparas.'
                        : 'Valor considerado saudável para o processo operativo.'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 px-6 py-3 flex justify-between border-t border-slate-100 text-[10px] font-bold text-slate-400 font-mono">
                <span>Dica: Use estes IDs para auditar no ERP</span>
                <span>Referência: {selectedOp.date}</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* App Footer branding design */}
      <footer className="mt-auto bg-slate-900 text-slate-400 border-t border-slate-850 px-4 md:px-8 py-6 text-center text-xs space-y-2">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-black text-white font-display text-base tracking-widest uppercase">Ferrosider Group</span>
            <span className="text-slate-500 text-[10px]">v1.4.2</span>
          </div>
          <p className="text-slate-500 leading-normal max-w-md md:text-right">
            Este software de Business Intelligence é um terminal secundário de monitoramento alimentado por conexões diretas do ERP corporativo da Ferrosider. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
