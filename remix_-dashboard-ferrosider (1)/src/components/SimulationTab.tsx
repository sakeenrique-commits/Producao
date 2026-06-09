import React, { useState } from 'react';
import { Sliders, RefreshCw, Sparkles, TrendingUp, HelpCircle, Save } from 'lucide-react';
import { MachineData } from '../types';
import { motion } from 'motion/react';

interface SimulationTabProps {
  initialMachines: MachineData[];
  totalInitialProduction: number;
  totalInitialRefuse: number;
}

export default function SimulationTab({
  initialMachines,
  totalInitialProduction,
  totalInitialRefuse,
}: SimulationTabProps) {
  // Encontra dinamicamente as máquinas críticas (gargalos) com refugo ativo
  // 1. Busca por correspondência no nome corporativo (como no modo local)
  // 2. Ou seleciona as máquinas ativas com maior nível de perdas do período carregado
  const criticalMachines = React.useMemo(() => {
    const keys = ['lt030', 'laser 10', 'toyota', 'mt002'];
    const matched = initialMachines.filter(m => 
      keys.some(k => m.name.toLowerCase().includes(k)) || 
      ['mach_lt030', 'mach_laser10', 'mach_toyota', 'mach_mt002'].includes(m.id)
    );
    
    const matchedIds = new Set(matched.map(m => m.id));
    const others = initialMachines
      .filter(m => !matchedIds.has(m.id) && m.refuse > 0)
      .sort((a, b) => b.refuse - a.refuse);
      
    // Une ambos os critérios e prioriza máquinas que tenham pelo menos algum refugo ativo no dia
    return [...matched, ...others]
      .filter(m => m.refuse > 0)
      .slice(0, 5); // Exibe os top 5 gargalos ativos para análise
  }, [initialMachines]);

  // Valores de simulação dinâmicos por máquina mapeada
  const [reductions, setReductions] = useState<Record<string, number>>({});

  // Sincroniza o estado de redução para que sempre contenha um valor válido [0-100] para cada máquina crítica carregada
  React.useEffect(() => {
    setReductions(prev => {
      const updated = { ...prev };
      criticalMachines.forEach(m => {
        if (updated[m.id] === undefined) {
          updated[m.id] = 0;
        }
      });
      return updated;
    });
  }, [criticalMachines]);

  const handleSliderChange = (id: string, value: number) => {
    setReductions(prev => ({
      ...prev,
      [id]: value
    }));
  };

  const resetSimulation = () => {
    const fresh: Record<string, number> = {};
    criticalMachines.forEach(m => {
      fresh[m.id] = 0;
    });
    setReductions(fresh);
  };

  // Computations
  let totalSavedKg = 0;
  
  criticalMachines.forEach(mach => {
    const reductionPercent = reductions[mach.id] || 0;
    const recPct = reductionPercent / 100;
    const saved = mach.refuse * recPct;
    totalSavedKg += saved;
  });

  const updatedTotalRefuse = Math.max(0, totalInitialRefuse - totalSavedKg);
  const updatedTotalProcessed = totalInitialProduction + totalInitialRefuse; // Processed remains the same
  const updatedProductionConforme = updatedTotalProcessed - updatedTotalRefuse;
  const updatedLossPct = (updatedTotalProcessed > 0) ? (updatedTotalRefuse / updatedTotalProcessed) * 100 : 0;

  const formatNumber = (num: number) => num.toLocaleString('pt-BR', { maximumFractionDigits: 0 });

  return (
    <div id="simulation_tab_root" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Simulation Sliders (Left Panel) */}
      <motion.div
        id="simulation_sliders_panel"
        initial={{ opacity: 0, x: -25 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 lg:col-span-2"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans">
                Otimização & Projeção Simulação
              </h3>
              <p className="text-xs text-slate-400">Simule a mitigação de refugos e perdas nos principais gargalos</p>
            </div>
          </div>
          <button
            onClick={resetSimulation}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reiniciar
          </button>
        </div>

        <div className="space-y-6">
          {criticalMachines.map(mach => {
            const currentReduction = reductions[mach.id] || 0;
            const originalRefuse = mach.refuse;
            const savedKg = (originalRefuse * currentReduction) / 100;
            const remainingRefuse = originalRefuse - savedKg;
            const remainingLossPct = (remainingRefuse / (mach.production + mach.refuse)) * 100;

            return (
              <div key={mach.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{mach.name}</h4>
                    <span className="text-[10px] text-slate-400 font-medium">Refugo Histórico: {originalRefuse} kg | Perda original: {mach.lossPercentage}%</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full">
                      Mitigação: -{currentReduction}%
                    </span>
                  </div>
                </div>

                {/* Slider */}
                <div className="flex items-center gap-4">
                  <span className="text-[10px] font-bold text-slate-400">0%</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={currentReduction}
                    onChange={(e) => handleSliderChange(mach.id, parseInt(e.target.value))}
                    className="flex-1 accent-blue-600 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none"
                  />
                  <span className="text-[10px] font-bold text-slate-400">100%</span>
                </div>

                {/* Real-time simulation info */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 pt-2 border-t border-slate-200/50 text-[11px] font-medium text-slate-500">
                  <div>
                    Economia: <span className="text-slate-800 font-bold font-mono">+{formatNumber(savedKg)} kg</span>
                  </div>
                  <div>
                    Novo Refugo: <span className="text-slate-800 font-bold font-mono">{formatNumber(remainingRefuse)} kg</span>
                  </div>
                  <div>
                    Nova Taxa: <span className={`${remainingLossPct > 3 ? 'text-rose-600' : 'text-emerald-600'} font-bold font-mono`}>
                      {remainingLossPct.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Real-Time Impact Dashboard (Right Panel) */}
      <motion.div
        id="simulation_impact_panel"
        initial={{ opacity: 0, x: 25 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-slate-900 rounded-xl border border-slate-800 p-5 text-white flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center gap-2 mb-6 border-b border-slate-800 pb-3">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider font-sans">
              Impacto Projetado no BI
            </h3>
          </div>

          <div className="space-y-6">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Refugo Mitigado (Total Salvo)</span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-3xl font-mono font-black text-emerald-400">{formatNumber(totalSavedKg)}</span>
                <span className="text-xs text-slate-400 font-semibold">kg</span>
              </div>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Nova Perda Geral Projetada</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className={`text-4xl font-mono font-black ${updatedLossPct < 2.44 ? 'text-emerald-400' : 'text-slate-200'}`}>
                  {updatedLossPct.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                </span>
                {totalSavedKg > 0 && (
                  <span className="text-xs text-emerald-500 font-bold bg-emerald-950/50 border border-emerald-900/50 px-2 py-0.5 rounded-md">
                    -{((totalInitialRefuse - updatedTotalRefuse) / totalInitialRefuse * 100).toFixed(0)}% refugo
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Status inicial de referência: 2,44%</p>
            </div>

            <div className="border-t border-slate-800/80 pt-4 space-y-3 text-xs">
              <div className="flex justify-between font-medium">
                <span className="text-slate-400">Novo Prod. Conforme:</span>
                <span className="font-mono text-emerald-400 font-bold">{formatNumber(updatedProductionConforme)} kg</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-400">Total Desperdício:</span>
                <span className="font-mono text-rose-400 font-bold">{formatNumber(updatedTotalRefuse)} kg</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-400">Eficiência Operacional:</span>
                <span className="font-mono text-cyan-400 font-extrabold">{(100 - updatedLossPct).toFixed(2)}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8">
          {totalSavedKg === 0 ? (
            <div className="p-3 bg-slate-850 rounded-lg text-slate-400 text-center text-xs border border-dashed border-slate-800/80">
              Mova os controles deslizantes ao lado para simular planos de ação e melhorias operacionais.
            </div>
          ) : (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-3 bg-emerald-950/30 rounded-lg border border-emerald-800/30 text-emerald-300 text-[11px]"
            >
              <div className="font-bold flex items-center gap-1.5 mb-1 text-emerald-400">
                <TrendingUp className="w-3.5 h-3.5" /> Recomendação Operativa:
              </div>
              Sua simulação salvará um valor estimado de **R$ {formatNumber(totalSavedKg * 8.5)}** (considerando R$ 8,50/kg de apara de aço). Recomenda-se focar na manutenção preditiva de LT030 e recalibração periódica da guia do LASER 10.
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
