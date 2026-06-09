import React from 'react';
import { Award, Trash2, ArrowUpRight, Search, Percent } from 'lucide-react';
import { OPData } from '../types';
import { motion } from 'motion/react';

interface OPListsProps {
  topProductiveOps: OPData[];
  topRefuseOps: OPData[];
  onSelectOp: (op: OPData) => void;
  selectedOpNumber?: string | null;
}

export default function OPLists({
  topProductiveOps,
  topRefuseOps,
  onSelectOp,
  selectedOpNumber,
}: OPListsProps) {

  const formatNumber = (num: number) => Math.round(num).toLocaleString('pt-BR');

  // Calcular totais e valores máximos dinamicamente para manter alinhamento com o banco de dados
  const totalProductive = topProductiveOps.reduce((sum, op) => sum + op.production, 0);
  const totalRefuse = topRefuseOps.reduce((sum, op) => sum + op.refuse, 0);

  const avgLossPercentage = topRefuseOps.length > 0
    ? topRefuseOps.reduce((sum, op) => sum + op.lossPercentage, 0) / topRefuseOps.length
    : 0;

  const maxProduction = topProductiveOps.length > 0
    ? Math.max(...topProductiveOps.map(op => op.production)) || 1
    : 12923;

  const maxRefuse = topRefuseOps.length > 0
    ? Math.max(...topRefuseOps.map(op => op.refuse)) || 1
    : 221;

  const getRankBadgeClass = (rank: number, isRefuse: boolean) => {
    if (rank === 1) return isRefuse ? 'bg-rose-100 text-rose-800 font-bold border border-rose-300' : 'bg-amber-100 text-amber-800 font-bold border border-amber-300';
    if (rank === 2) return isRefuse ? 'bg-orange-100 text-orange-800 font-bold border border-orange-200' : 'bg-slate-100 text-slate-700 font-bold border border-slate-300';
    if (rank === 3) return isRefuse ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-orange-50 text-orange-800 border border-amber-200';
    return 'bg-slate-50 text-slate-500 border border-slate-200';
  };

  return (
    <div id="op_lists_grid" className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Top 10 OPs - Maior Produtividade */}
      <motion.div
        id="top_productive_container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden flex flex-col"
      >
        <div className="bg-slate-900 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-sky-500/20 text-sky-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-sans">
                TOP 10 OPs - Maior Produtividade
              </h3>
              <p className="text-[10px] text-slate-400">Ordenado por volume total produzido no período</p>
            </div>
          </div>
          <span className="text-xs font-mono font-medium text-sky-400 bg-sky-950 px-2 py-0.5 rounded-full border border-sky-800/50">
            Total Top 10: {formatNumber(totalProductive)} kg
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider font-sans">
                <th className="py-3 px-4 w-12 text-center">RANK</th>
                <th className="py-3 px-4 w-24">OP</th>
                <th className="py-3 px-4">MÁQUINA</th>
                <th className="py-3 px-4 text-right">PRODUÇÃO (kg)</th>
                <th className="py-3 px-4 text-center w-12">AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {topProductiveOps.map((op, index) => {
                const rank = index + 1;
                const isSelected = selectedOpNumber === op.opNumber;
                return (
                  <tr
                    key={`prod-${op.opNumber}-${index}`}
                    onClick={() => onSelectOp(op)}
                    className={`group border-b border-slate-50 hover:bg-sky-50/20 cursor-pointer transition-colors duration-150 ${
                      isSelected ? 'bg-sky-50' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 text-center">
                      <span className={`w-6 h-6 inline-flex items-center justify-center rounded-full text-xs font-semibold ${getRankBadgeClass(rank, false)}`}>
                        {rank}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono text-xs font-bold text-slate-800 group-hover:text-sky-600 transition-colors">
                        {op.opNumber}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="text-slate-600 text-xs font-medium">{op.machineName}</div>
                      <div className="text-[10px] text-slate-400">{op.departmentName}</div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-700 text-xs">
                      {formatNumber(op.production)}
                      <div className="w-24 bg-slate-100 h-1 rounded-full overflow-hidden ml-auto mt-1">
                        <div
                           className="bg-sky-500 h-full rounded-full"
                           style={{ width: `${Math.min(100, (op.production / maxProduction) * 100)}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <button className="p-1 rounded-md text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors border-0 cursor-pointer">
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Top 10 OPs - Maior Refugo */}
      <motion.div
        id="top_refuse_container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden flex flex-col"
      >
        <div className="bg-rose-950 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-rose-500/20 text-rose-400">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-sans">
                TOP 10 OPs - Maior Refugo
              </h3>
              <p className="text-[10px] text-rose-300 opacity-90">Por volume absoluto gerado no período</p>
            </div>
          </div>
          <span className="text-xs font-mono font-medium text-rose-400 bg-rose-950 px-2 py-0.5 rounded-full border border-rose-800/50">
            Total Top 10: {formatNumber(totalRefuse)} kg | Média Perda: {avgLossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-rose-50/30 border-b border-rose-50 text-rose-900/60 text-[10px] font-bold uppercase tracking-wider font-sans">
                <th className="py-3 px-4 w-12 text-center">RANK</th>
                <th className="py-3 px-4 w-24">OP</th>
                <th className="py-3 px-4">MÁQUINA</th>
                <th className="py-3 px-4 text-right">REFUGO (kg)</th>
                <th className="py-3 px-4 text-right">% PERDA</th>
                <th className="py-3 px-4 text-center w-12">AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {topRefuseOps.map((op, index) => {
                const rank = index + 1;
                const isSelected = selectedOpNumber === op.opNumber;
                return (
                  <tr
                    key={`refuse-${op.opNumber}-${index}`}
                    onClick={() => onSelectOp(op)}
                    className={`group border-b border-slate-50 hover:bg-rose-50/10 cursor-pointer transition-colors duration-150 ${
                      isSelected ? 'bg-rose-50/30' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 text-center">
                      <span className={`w-6 h-6 inline-flex items-center justify-center rounded-full text-xs font-semibold ${getRankBadgeClass(rank, true)}`}>
                        {rank}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono text-xs font-bold text-slate-800 group-hover:text-rose-600 transition-colors">
                        {op.opNumber}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="text-slate-600 text-xs font-medium">{op.machineName}</div>
                      <div className="text-[10px] text-slate-400">{op.departmentName}</div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-rose-600 text-xs">
                      {formatNumber(op.refuse)}
                      <div className="w-16 bg-slate-100 h-1 rounded-full overflow-hidden ml-auto mt-1">
                        <div
                          className="bg-rose-500 h-full rounded-full"
                          style={{ width: `${Math.min(100, (op.refuse / maxRefuse) * 100)}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold ${
                        op.lossPercentage >= 15 ? 'bg-rose-100 text-rose-800' :
                        op.lossPercentage >= 5 ? 'bg-orange-100 text-orange-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {op.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <button className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors">
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
