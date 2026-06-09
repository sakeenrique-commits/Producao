import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  AlertTriangle, 
  Clock, 
  Activity, 
  Cpu, 
  Search, 
  X, 
  HelpCircle,
  ArrowUpDown,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { StopMotiveData } from '../types';

interface StopsMotivePanelProps {
  stopsMotive: StopMotiveData[];
}

// Cache do lado do cliente para poupar requisições adicionais de IA ao alternar filtros ou datas
const clientStopsInsightsCache = new Map<string, { highlights: { title: string; desc: string }[]; attentions: { title: string; desc: string }[] }>();

export default function StopsMotivePanel({ stopsMotive = [] }: StopsMotivePanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMachineFilter, setSelectedMachineFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<'durationHours' | 'occurrences'>('durationHours');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Controle de Insights Generativos (Gemini / Heurística fallback)
  const [activeHighlights, setActiveHighlights] = useState<{ title: string; desc: string }[]>([]);
  const [activeAttentions, setActiveAttentions] = useState<{ title: string; desc: string }[]>([]);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiSource, setAiSource] = useState<'heuristic' | 'gemini'>('heuristic');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Obter lista única de máquinas para o seletor de filtros
  const machineList = useMemo(() => {
    const list = new Set<string>();
    stopsMotive.forEach(d => {
      if (d.machine) list.add(d.machine);
    });
    return ['ALL', ...Array.from(list)];
  }, [stopsMotive]);

  // Aplicar filtros e pesquisa nos motivos carregados do banco de dados
  const filteredData = useMemo(() => {
    return stopsMotive
      .filter(item => {
        const matchesMachine = selectedMachineFilter === 'ALL' || item.machine === selectedMachineFilter;
        const matchesSearch = !searchTerm.trim() || 
          item.motive.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.machine.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesMachine && matchesSearch;
      })
      .sort((a, b) => {
        const factor = sortOrder === 'desc' ? 1 : -1;
        if (sortField === 'durationHours') {
          return (b.durationHours - a.durationHours) * factor;
        } else {
          return (b.occurrences - a.occurrences) * factor;
        }
      });
  }, [stopsMotive, selectedMachineFilter, searchTerm, sortField, sortOrder]);

  // KPIs Calculados Dinamicamente
  const kpis = useMemo(() => {
    let totalHours = 0;
    let totalOccurrences = 0;
    const motiveHours: Record<string, number> = {};
    const machineHours: Record<string, number> = {};

    filteredData.forEach(item => {
      totalHours += item.durationHours;
      totalOccurrences += item.occurrences;
      
      motiveHours[item.motive] = (motiveHours[item.motive] || 0) + item.durationHours;
      machineHours[item.machine] = (machineHours[item.machine] || 0) + item.durationHours;
    });

    let topMotive = 'Nenhum';
    let maxMotiveHours = 0;
    Object.entries(motiveHours).forEach(([mot, hrs]) => {
      if (hrs > maxMotiveHours) {
        maxMotiveHours = hrs;
        topMotive = mot;
      }
    });

    let topMachine = 'Nenhuma';
    let maxMachineHours = 0;
    Object.entries(machineHours).forEach(([mach, hrs]) => {
      if (hrs > maxMachineHours) {
        maxMachineHours = hrs;
        topMachine = mach;
      }
    });

    return {
      totalHours,
      totalOccurrences,
      topMotive,
      topMachine,
      motiveCount: Object.keys(motiveHours).length
    };
  }, [filteredData]);

  // Agrupamento de Motivos para o Gráfico de Barras Horizontal (Top 6)
  const chartData = useMemo(() => {
    const motiveMap: Record<string, { motive: string; duration: number; occurrences: number }> = {};
    
    filteredData.forEach(d => {
      if (!motiveMap[d.motive]) {
        motiveMap[d.motive] = { motive: d.motive, duration: 0, occurrences: 0 };
      }
      motiveMap[d.motive].duration += d.durationHours;
      motiveMap[d.motive].occurrences += d.occurrences;
    });

    return Object.values(motiveMap)
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 6);
  }, [filteredData]);

  const maxMotiveVal = useMemo(() => {
    if (chartData.length === 0) return 1;
    return Math.max(...chartData.map(c => c.duration), 1);
  }, [chartData]);

  // Insights Heurísticos como backup offline imediato
  const heuristicInsights = useMemo(() => {
    const highlights: { title: string; desc: string }[] = [];
    const attentions: { title: string; desc: string }[] = [];

    if (!stopsMotive || stopsMotive.length === 0) {
      return {
        highlights: [
          { title: "Estabilidade Operacional", desc: "Nenhum evento crítico ou parada imprevista registrada no período selecionado." }
        ],
        attentions: [
          { title: "Aguardando Apontamentos", desc: "Nenhuns logs de paradas registrados nesta data." }
        ]
      };
    }

    // Identificar categorias de motivos
    const setupStops = stopsMotive.filter(s => 
      s.motive.toLowerCase().includes('setup') || 
      s.motive.toLowerCase().includes('troca') || 
      s.motive.toLowerCase().includes('ajuste') || 
      s.motive.toLowerCase().includes('regulagem') ||
      s.motive.toLowerCase().includes('limpeza')
    );
    const correctiveStops = stopsMotive.filter(s => 
      s.motive.toLowerCase().includes('manutenção') || 
      s.motive.toLowerCase().includes('corretiva') || 
      s.motive.toLowerCase().includes('mecânica') || 
      s.motive.toLowerCase().includes('elétrica') || 
      s.motive.toLowerCase().includes('quebra')
    );
    const supplyStops = stopsMotive.filter(s => 
      s.motive.toLowerCase().includes('falta de m') || 
      s.motive.toLowerCase().includes('materia') || 
      s.motive.toLowerCase().includes('suprimento') || 
      s.motive.toLowerCase().includes('bobina')
    );

    const totalSetupHours = setupStops.reduce((acc, curr) => acc + curr.durationHours, 0);
    const totalCorrectiveHours = correctiveStops.reduce((acc, curr) => acc + curr.durationHours, 0);

    // 1. Geração de Destaques Positivos (Positive Highlights)
    if (correctiveStops.length === 0) {
      highlights.push({
        title: "Disponibilidade Perfeita de Ativos",
        desc: "Excepcional! Não foram identificadas interrupções por manutenção corretiva ou quebra mecânica/elétrica hoje."
      });
    } else {
      // Listar máquinas sem quebra corretiva
      const inactiveInCorrective = Array.from(new Set(stopsMotive
        .filter(s => !correctiveStops.some(cs => cs.machine === s.machine))
        .map(s => s.machine)
      )).slice(0, 2);
      
      if (inactiveInCorrective.length > 0) {
        highlights.push({
          title: "Ativos Livres de Paradas Corretivas",
          desc: `Equipamentos como ${inactiveInCorrective.join(" e ")} operaram livres de manutenções corretivas emergenciais de longa duração.`
        });
      }
    }

    if (setupStops.length > 0) {
      const bestSetup = [...setupStops].sort((a, b) => a.durationHours - b.durationHours)[0];
      highlights.push({
        title: "Setup Ágil no Posto de Trabalho",
        desc: `O ativo ${bestSetup.machine} executou tempos favoráveis de setup, acumulando apenas ${bestSetup.durationHours.toFixed(2)}h.`
      });
    }

    // Total de horas inativas gerais baixas
    const totalHoursVal = stopsMotive.reduce((acc, curr) => acc + curr.durationHours, 0);
    if (totalHoursVal < 8.0) {
      highlights.push({
        title: "Excelente Aproveitamento de Turno",
        desc: `O somatório de tempo ocioso geral (${totalHoursVal.toFixed(2)}h) está abaixo da média histórica, refletindo alto OEE.`
      });
    }

    // 2. Geração de Pontos de Atenção (Attention alerts)
    if (correctiveStops.length > 0) {
      const worstCorrective = [...correctiveStops].sort((a, b) => b.durationHours - a.durationHours)[0];
      attentions.push({
        title: "Manutenção Corretiva Ativa",
        desc: `Alerta na máquina ${worstCorrective.machine} devido a "${worstCorrective.motive}" totalizando ${worstCorrective.durationHours.toFixed(2)}h de indisponibilidade.`
      });
    }

    if (supplyStops.length > 0) {
      const totalSupplyHours = supplyStops.reduce((acc, curr) => acc + curr.durationHours, 0);
      const mainSupplyMach = supplyStops[0].machine;
      attentions.push({
        title: "Restrição de Logística de Abastecimento",
        desc: `Paradas por falta de matéria-prima/insumos em ${mainSupplyMach} somaram ${totalSupplyHours.toFixed(2)}h. Necessário alinhar reabastecimento de bobina.`
      });
    }

    const maxOccurrencesStop = [...stopsMotive].sort((a, b) => b.occurrences - a.occurrences)[0];
    if (maxOccurrencesStop && maxOccurrencesStop.occurrences >= 2) {
      attentions.push({
        title: "Interrupções Intermitentes Recorrentes",
        desc: `O motivo "${maxOccurrencesStop.motive}" foi acionado ${maxOccurrencesStop.occurrences} vezes na máquina ${maxOccurrencesStop.machine}, indicando instabilidade contínua.`
      });
    }

    const totalOccurrencesAll = stopsMotive.reduce((acc, curr) => acc + curr.occurrences, 0);
    if (totalOccurrencesAll > 10) {
      attentions.push({
        title: "Alerta de Microparadas Acumuladas",
        desc: `Alta insistência de microparadas (${totalOccurrencesAll} registros) gera desgaste operacional e fadiga do setup mecânico.`
      });
    }

    // Fallsbacks se vazios
    if (highlights.length === 0) {
      highlights.push({
        title: "Indicadores Operacionais",
        desc: "Tempos de paradas dentro do planejado para a configuração de processos integrados."
      });
    }
    if (attentions.length === 0) {
      attentions.push({
        title: "Nenhum Desvio Crítico",
        desc: "Todas as paradas relatadas estão associadas a cronogramas planejados e manutenções preventivas regulamentares."
      });
    }

    return {
      highlights: highlights.slice(0, 3),
      attentions: attentions.slice(0, 3)
    };
  }, [stopsMotive]);

  // Carrega e atualiza de modo Generativo / Inteligente via API (Gemini)
  useEffect(() => {
    if (!stopsMotive || stopsMotive.length === 0) {
      setActiveHighlights(heuristicInsights.highlights);
      setActiveAttentions(heuristicInsights.attentions);
      setAiSource('heuristic');
      return;
    }

    const cacheKey = JSON.stringify(stopsMotive.map(s => s.machine + s.motive + s.durationHours + s.occurrences));
    if (clientStopsInsightsCache.has(cacheKey)) {
      const cached = clientStopsInsightsCache.get(cacheKey)!;
      setActiveHighlights(cached.highlights);
      setActiveAttentions(cached.attentions);
      setAiSource('gemini');
      return;
    }

    // Define a Heurística como fallback instantâneo/inicial offline enquanto a IA carrega
    setActiveHighlights(heuristicInsights.highlights);
    setActiveAttentions(heuristicInsights.attentions);
    setAiSource('heuristic');

    setIsGeneratingAI(true);
    fetch('/api/ai-stops-insights', {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stopsMotive })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Falha HTTP");
        return res.json();
      })
      .then((data) => {
        if (data && data.success) {
          setQuotaExceeded(!!data.quotaExceeded);
          if (data.ai_generated && data.highlights && data.attentions) {
            setActiveHighlights(data.highlights);
            setActiveAttentions(data.attentions);
            setAiSource('gemini');
            clientStopsInsightsCache.set(cacheKey, {
              highlights: data.highlights,
              attentions: data.attentions
            });
          } else {
            setAiSource('heuristic');
          }
        } else {
          setAiSource('heuristic');
        }
      })
      .catch((err) => {
        console.warn("Falha ao buscar insights generativos de paradas (Gemini), mantendo Heurística local:", err);
        setAiSource('heuristic');
      })
      .finally(() => {
        setIsGeneratingAI(false);
      });
  }, [stopsMotive, heuristicInsights]);

  const toggleSort = (field: 'durationHours' | 'occurrences') => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedMachineFilter('ALL');
  };

  const formatHours = (h: number) => h.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + 'h';

  return (
    <div id="stops_motive_wrapper" className="space-y-6">
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Tempo Total Parado</span>
            <h3 className="text-xl font-extrabold text-slate-800 leading-none mt-1">
              {formatHours(kpis.totalHours)}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">No período selecionado</p>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-xl">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Qtd. Ocorrências</span>
            <h3 className="text-xl font-extrabold text-slate-800 leading-none mt-1">
              {kpis.totalOccurrences.toLocaleString('pt-BR')} registros
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Média de {(kpis.totalOccurrences / Math.max(1, kpis.motiveCount)).toFixed(1)} por motivo</p>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block truncate">Maior Gargalo (Motivo)</span>
            <h3 className="text-sm font-extrabold text-slate-800 leading-tight mt-1 truncate" title={kpis.topMotive}>
              {kpis.topMotive}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Impacto crítico nas operações</p>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Cpu className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block truncate">Máquina mais Inativa</span>
            <h3 className="text-sm font-extrabold text-slate-800 leading-tight mt-1 truncate" title={kpis.topMachine}>
              {kpis.topMachine}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Foco prioritário para manutenção</p>
          </div>
        </div>
      </div>

      {/* Seção de Destaques e Pontos de Atenção baseados nos dados das paradas */}
      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-center px-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Análise Avançada de Processo
          </span>
          <div className="flex items-center gap-2">
            {isGeneratingAI ? (
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"></span>
                Consultando Inteligência Artificial...
              </span>
            ) : aiSource === 'gemini' ? (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100/80 shadow-sm">
                ✨ Insights IA Generativa (Gemini)
              </span>
            ) : quotaExceeded ? (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200 shadow-sm">
                ⚠️ Quota Excedida (Backup Ativo)
              </span>
            ) : (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 shadow-sm">
                ⚡ Heurística Operacional Local
              </span>
            )}
          </div>
        </div>

        {quotaExceeded && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-xs flex gap-3 items-start shadow-xs animate-fade-in">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold block mb-0.5 text-amber-900">Análise de IA Temporariamente Suspensa por Limites de Uso</strong>
              <p className="text-amber-700/90 leading-tight">
                Os insights de paradas estão operando sob <strong>Heurística Operacional Local Estável de Backup</strong> para garantir relatórios instantâneos e ininterruptos enquanto o limite temporário de quota do Gemini é restabelecido.
              </p>
            </div>
          </div>
        )}

        <div id="stops_insights_cards_group" className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 p-4 rounded-3xl border border-slate-100">
          {/* Destaques Positivos */}
          <div className="bg-white rounded-2xl border border-emerald-100/80 p-5 space-y-4 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Destaques Positivos</h3>
                <p className="text-[10px] text-slate-400">Indicadores de alta disponibilidade e eficiência de processo</p>
              </div>
            </div>
            
            <div className="space-y-3 pt-1">
              {activeHighlights.map((item, idx) => (
                <div key={idx} className="flex gap-3 items-start">
                  <span className="text-[10px] font-extrabold text-emerald-600 mt-0.5 border border-emerald-100 bg-emerald-50/50 rounded-md px-1.5 py-0.5 leading-none">
                    ✓
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-700">{item.title}</h4>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pontos de Atenção */}
          <div className="bg-white rounded-2xl border border-amber-100/80 p-5 space-y-4 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Pontos de Atenção</h3>
                <p className="text-[10px] text-slate-400 font-sans">Gargalos logísticos ou manutenções com potencial de otimização</p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              {activeAttentions.map((item, idx) => (
                <div key={idx} className="flex gap-3 items-start">
                  <span className="text-[10px] font-extrabold text-amber-600 mt-0.5 border border-amber-100 bg-amber-50/55 rounded-md px-1.5 py-0.5 leading-none font-mono">
                    !
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-700">{item.title}</h4>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Horizontal Charts + Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Column 1: Filter bar control & Horizontal Chart of Motives (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Filtros de Paradas</h3>
            
            <div className="space-y-3">
              {/* Text Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Pesquisar motivo/ativo..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200 absolute right-1.5 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-3" />
                  </button>
                )}
              </div>

              {/* Machine selector */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1">Filtrar por Ativo/Máquina</label>
                <select
                  value={selectedMachineFilter}
                  onChange={(e) => setSelectedMachineFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                >
                  {machineList.map(mach => (
                    <option key={mach} value={mach}>
                      {mach === 'ALL' ? '🔍 TODOS OS ATIVOS' : mach}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reset Control */}
              {(searchTerm || selectedMachineFilter !== 'ALL') && (
                <button
                  onClick={handleClearFilters}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-all"
                >
                  Limpar todos os filtros (Limpar)
                </button>
              )}
            </div>
          </div>

          {/* Graphical Top Causes (Horizontal Bar Chart) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Distribuição dos Motivos</h3>
              <p className="text-[10px] text-slate-400">Classificação por impacto em volume de horas ociosas (Top 6 motivos)</p>
            </div>

            {chartData.length === 0 ? (
              <div className="py-12 text-center text-slate-450 flex flex-col items-center justify-center gap-2">
                <HelpCircle className="w-8 h-8 text-slate-300" />
                <span className="text-xs">Nenhum registro encontrado</span>
              </div>
            ) : (
              <div className="space-y-4">
                {chartData.map((item, idx) => {
                  const pct = (item.duration / maxMotiveVal) * 100;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-slate-700 truncate max-w-[70%]" title={item.motive}>
                          {item.motive}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-500 whitespace-nowrap">
                          {formatHours(item.duration)} <span className="text-[9px] font-normal text-slate-400">({item.occurrences}x)</span>
                        </span>
                      </div>
                      
                      {/* Custom styled horizontal bar */}
                      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, delay: idx * 0.05 }}
                          className={`h-full rounded-full ${
                            idx === 0 ? 'bg-rose-500' :
                            idx === 1 ? 'bg-red-400' :
                            idx === 2 ? 'bg-amber-400' : 'bg-slate-400'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Stop occurrences details table (7 cols) */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Detalhes dos Apontamentos de Paradas</h3>
                <p className="text-[10px] text-slate-400">Visualização de registros associados do banco em tempo de execução</p>
              </div>
              <span className="text-[10px] font-bold font-mono px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 whitespace-nowrap">
                {filteredData.length} registros
              </span>
            </div>

            {/* Table Container */}
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse min-w-[500px]">
                <thead>
                  <tr className="bg-slate-50 text-[10px] uppercase tracking-wider font-extrabold text-slate-400 border-b border-slate-150">
                    <th className="py-3 px-4">Máquina Ativa</th>
                    <th className="py-3 px-4">Motivo Lançado</th>
                    
                    <th className="py-3 px-4 text-center cursor-pointer select-none group" onClick={() => toggleSort('occurrences')}>
                      <span className="flex items-center justify-center gap-1 hover:text-slate-700">
                        Ocorrências
                        <ArrowUpDown className={`w-3 h-3 ${sortField === 'occurrences' ? 'text-indigo-600' : 'text-slate-350 opacity-50 group-hover:opacity-100'}`} />
                      </span>
                    </th>
                    
                    <th className="py-3 px-4 text-center cursor-pointer select-none group" onClick={() => toggleSort('durationHours')}>
                      <span className="flex items-center justify-center gap-1 hover:text-slate-700">
                        Período Parado
                        <ArrowUpDown className={`w-3 h-3 ${sortField === 'durationHours' ? 'text-indigo-600' : 'text-slate-350 opacity-50 group-hover:opacity-100'}`} />
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-12 text-center text-slate-400">
                        Nenhum detalhe de parada coincide com os filtros aplicados neste período.
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((item, idx) => (
                      <tr 
                        key={idx} 
                        className="hover:bg-slate-50/60 transition-colors"
                      >
                        <td className="py-3 px-4 font-bold text-slate-700">
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block" />
                            {item.machine}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-600">
                          {item.motive}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-slate-500">
                          {item.occurrences}x
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-block px-2.5 py-1 rounded-full font-mono font-bold text-[11px] ${
                            item.durationHours >= 2.0 ? 'bg-red-50 text-red-600 border border-red-100' :
                            item.durationHours >= 1.0 ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                            'bg-slate-50 text-slate-600 border border-slate-100'
                          }`}>
                            {formatHours(item.durationHours)}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
