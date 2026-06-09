import React from 'react';
import { CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { InsightItem } from '../types';
import { motion } from 'motion/react';

interface InsightsPanelProps {
  insights: InsightItem[];
  onSelectTarget: (type: 'machine' | 'department', targetId: string) => void;
  activeFilter?: { type: 'machine' | 'department'; id: string } | null;
  isGeneratingAI?: boolean;
  aiSource?: 'gemini' | 'heuristic';
  quotaExceeded?: boolean;
}

export default function InsightsPanel({
  insights,
  onSelectTarget,
  activeFilter,
  isGeneratingAI = false,
  aiSource = 'heuristic',
  quotaExceeded = false
}: InsightsPanelProps) {
  const positives = insights.filter(i => i.type === 'positive');
  const attentions = insights.filter(i => i.type === 'attention');

  return (
    <div id="insights_panel_wrapper" className="space-y-4">
      {/* AI & BI Intelligence Status Header Bar */}
      <div className="bg-slate-900 text-white rounded-xl py-3 px-5 border border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3">
          <div className="relative flex h-3 w-3">
            {isGeneratingAI ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
              </>
            ) : aiSource === 'gemini' ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-50"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </>
            ) : quotaExceeded ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-50"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
              </>
            ) : (
              <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
            )}
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Insights de Negócio & BI</h4>
            <p className="text-[10px] text-slate-400 leading-none mt-0.5">Diagnósticos e alertas atualizados com base nos apontamentos do período</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isGeneratingAI ? (
            <span className="text-[11px] font-semibold bg-cyan-950/80 text-cyan-400 px-2.5 py-1 rounded-full border border-cyan-800/50 flex items-center gap-1.5 animate-pulse">
              <span className="inline-block animate-spin rounded-full h-2 w-2 border-slate-500 border-t-cyan-400"></span>
              Gemini AI: Analisando Métricas...
            </span>
          ) : aiSource === 'gemini' ? (
            <span className="text-[11px] font-bold bg-emerald-950/80 text-emerald-400 px-3 py-1 rounded-full border border-emerald-800/50 flex items-center gap-1">
              ✦ IA Generativa Ativa
            </span>
          ) : quotaExceeded ? (
            <span className="text-[11px] font-medium bg-amber-950/80 text-amber-400 px-3 py-1 rounded-full border border-amber-800/50 flex items-center gap-1 select-none">
              ⚠️ Quota Excedida (Backup Ativo)
            </span>
          ) : (
            <span className="text-[11px] font-medium bg-slate-800 text-slate-300 px-3 py-1 rounded-full border border-slate-700 select-none">
              ⚙ Heurística Local Ativa
            </span>
          )}
          <span className="text-[10px] text-indigo-400 font-semibold bg-indigo-950 px-2.5 py-1 rounded-full border border-indigo-900/60 shadow-inner">
            Integração Gratuita
          </span>
        </div>
      </div>

      {quotaExceeded && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3.5 text-xs flex gap-3 items-start shadow-sm animate-fade-in">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block mb-0.5 text-amber-900">Limite de requisições do Gemini atingido temporariamente (Erro 429)</strong>
            <p className="text-amber-700/80 leading-normal">
              A Ferrosider está operando sob o <strong>Circuito de Segurança Industrial de Backup</strong>. Seus relatórios e diagnósticos foram gerados via Heurística Avançada para manter as análises disponíveis e rápidas até que a cota seja renovada.
            </p>
          </div>
        </div>
      )}

      <div id="insights_panel_container" className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Positivos */}
      <motion.div
        id="positives_box"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-xl p-5 border border-emerald-100 shadow-sm flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-md bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-emerald-800 uppercase tracking-wider font-sans">
              Destaques Positivos
            </h3>
          </div>

          <div className="space-y-3">
            {positives.map((item) => {
              const isActive = activeFilter?.id === item.targetId;
              return (
                <div
                  key={item.id}
                  onClick={() => item.targetId && item.targetType && onSelectTarget(item.targetType, item.targetId)}
                  className={`group p-3 rounded-lg border text-sm transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium'
                      : 'border-slate-100 hover:border-emerald-200 hover:bg-emerald-50/30 text-slate-600'
                  }`}
                >
                  <div className="flex gap-2.5 items-start">
                    <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✓</span>
                    <div className="flex-1">
                      <p className="leading-relaxed">{item.text}</p>
                      {item.targetId && (
                        <span className="text-[10px] font-semibold text-emerald-600 mt-1.5 inline-flex items-center gap-1 opacity-80 group-hover:opacity-100">
                          Clique para detalhar <ArrowRight className="w-2.5 h-2.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Pontos de Atenção */}
      <motion.div
        id="attentions_box"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-xl p-5 border border-rose-100 shadow-sm flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-md bg-rose-50 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-rose-800 uppercase tracking-wider font-sans">
              Pontos de Atenção
            </h3>
          </div>

          <div className="space-y-3">
            {attentions.map((item) => {
              const isActive = activeFilter?.id === item.targetId;
              return (
                <div
                  key={item.id}
                  onClick={() => item.targetId && item.targetType && onSelectTarget(item.targetType, item.targetId)}
                  className={`group p-3 rounded-lg border text-sm transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-rose-50 border-rose-300 text-rose-900 font-medium'
                      : 'border-slate-100 hover:border-rose-200 hover:bg-rose-50/30 text-slate-600'
                  }`}
                >
                  <div className="flex gap-2.5 items-start">
                    <span className="text-rose-500 font-bold shrink-0 mt-0.5">⚠</span>
                    <div className="flex-1">
                      <p className="leading-relaxed">{item.text}</p>
                      {item.targetId && (
                        <span className="text-[10px] font-semibold text-rose-600 mt-1.5 inline-flex items-center gap-1 opacity-80 group-hover:opacity-100">
                          Clique para detalhar <ArrowRight className="w-2.5 h-2.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  </div>
  );
}
