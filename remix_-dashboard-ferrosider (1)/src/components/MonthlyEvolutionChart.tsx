import React, { useState } from 'react';
import { 
  ComposedChart, 
  Bar, 
  Line, 
  Area,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { MonthlyEvolutionData } from '../types';
import { Calendar, TrendingUp, TrendingDown, HelpCircle, AlertTriangle, ShieldCheck } from 'lucide-react';

interface MonthlyEvolutionChartProps {
  data: MonthlyEvolutionData[];
  year: number;
}

export default function MonthlyEvolutionChart({ data, year }: MonthlyEvolutionChartProps) {
  const [activeMetric, setActiveMetric] = useState<'both' | 'rates'>('both');

  const formatNumber = (num: number) => Math.round(num).toLocaleString('pt-BR');
  const formatPercent = (num: number) => num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';

  // Calculate high-level monthly summaries
  const totalProd = data.reduce((acc, d) => acc + d.production, 0);
  const totalRef = data.reduce((acc, d) => acc + d.refuse, 0);
  const avgLoss = totalProd + totalRef > 0 ? (totalRef / (totalProd + totalRef)) * 100 : 0;

  // Find worst scrap month
  const worstMonth = [...data].sort((a, b) => b.lossPercentage - a.lossPercentage)[0];
  // Find highest production month
  const bestProdMonth = [...data].sort((a, b) => b.production - a.production)[0];

  // Map to Portuguese complete names for readability
  const monthFullNames: Record<string, string> = {
    Jan: 'Janeiro', Fev: 'Fevereiro', Mar: 'Março', Abr: 'Abril',
    Mai: 'Maio', Jun: 'Junho', Jul: 'Julho', Ago: 'Agosto',
    Set: 'Setembro', Out: 'Outubro', Nov: 'Novembro', Dez: 'Dezembro'
  };

  const formattedChartData = data.map(d => ({
    ...d,
    'Produção (kg)': d.production,
    'Refugo (kg)': d.refuse,
    'Perda (%)': d.lossPercentage,
    'Meta Perda (%)': 3.0
  }));

  return (
    <div id="monthly_evolution_root" className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 flex flex-col gap-6">
      {/* Header Block */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans flex items-center gap-2">
            <Calendar className="w-4 h-4 text-rose-500" />
            Evolução Mensal da Produtividade ({year})
          </h3>
          <p className="text-xs text-slate-400">Análise histórica consolidada de volumes e taxas de desperdício mês a mês</p>
        </div>

        {/* View mode buttons */}
        <div className="flex bg-slate-100 p-1 rounded-lg gap-1 self-stretch sm:self-auto">
          <button
            onClick={() => setActiveMetric('both')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
              activeMetric === 'both'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Volume vs Perda
          </button>
          <button
            onClick={() => setActiveMetric('rates')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
              activeMetric === 'rates'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Taxa de Perda vs Meta
          </button>
        </div>
      </div>

      {/* Mini KPIs Indicators Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* KPI 1 - Average Loss */}
        <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center gap-4">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
            avgLoss > 3.0 ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'
          }`}>
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Taxa Média de Perda</span>
            <strong className="text-lg text-slate-800 font-extrabold block">{formatPercent(avgLoss)}</strong>
            <span className="text-[9px] text-slate-500 flex items-center gap-1 mt-0.5">
              {avgLoss <= 3.0 ? (
                <>
                  <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" /> Restrito abaixo da meta (3,0%)
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" /> Acima da meta recomendável
                </>
              )}
            </span>
          </div>
        </div>

        {/* KPI 2 - Worst Month */}
        {worstMonth && (
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Gargalo (Maior % Perda)</span>
              <strong className="text-lg text-rose-600 font-extrabold block">
                {monthFullNames[worstMonth.monthName] || worstMonth.monthName}
              </strong>
              <span className="text-[9px] text-slate-500 block">
                Índice crítico de <strong>{formatPercent(worstMonth.lossPercentage)}</strong> ({formatNumber(worstMonth.refuse)} kg)
              </span>
            </div>
          </div>
        )}

        {/* KPI 3 - Best Volume Month */}
        {bestProdMonth && (
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Pico de Produção</span>
              <strong className="text-lg text-sky-600 font-extrabold block">
                {monthFullNames[bestProdMonth.monthName] || bestProdMonth.monthName}
              </strong>
              <span className="text-[9px] text-slate-500 block">
                Volume recorde de <strong>{formatNumber(bestProdMonth.production)} kg</strong> conforme
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Main Chart Rendering Container */}
      <div className="h-[280px] w-full pt-1">
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center bg-slate-50 rounded-lg border border-dashed border-slate-200">
            <p className="text-slate-400 text-xs font-semibold">Sem dados de registros mensais disponíveis para {year}</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {activeMetric === 'both' ? (
              <ComposedChart
                data={formattedChartData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis 
                  dataKey="monthName" 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }}
                  axisLine={{ stroke: '#f1f5f9' }}
                  tickLine={false}
                />
                
                {/* Left Y Axis for Volumes */}
                <YAxis 
                  yAxisId="left"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  tickFormatter={(val) => Math.round(val / 1000) + 'k'}
                  axisLine={false}
                  tickLine={false}
                />

                {/* Right Y Axis for Percentages */}
                <YAxis 
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: '#f43f5e', fontSize: 10 }}
                  tickFormatter={(val) => val + '%'}
                  domain={[0, (dataMax: number) => Math.max(8, Math.ceil(dataMax + 1))]}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderRadius: '8px', 
                    border: 'none', 
                    color: '#ffffff',
                    fontSize: '11px',
                    padding: '8px 12px'
                  }}
                  formatter={(value: any, name: any) => {
                    if (name === 'Perda (%)') return [formatPercent(value), name];
                    return [formatNumber(value) + ' kg', name];
                  }}
                  labelFormatter={(label) => `Mês: ${monthFullNames[label as string] || label}`}
                />
                
                <Legend 
                  verticalAlign="top" 
                  height={36} 
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}
                />

                {/* Production Volume (Area chart for gradient visual) */}
                <Area 
                  yAxisId="left"
                  type="monotone" 
                  dataKey="Produção (kg)" 
                  fill="#e0f2fe" 
                  stroke="#38bdf8" 
                  strokeWidth={2}
                  dot={{ r: 2, stroke: '#38bdf8', strokeWidth: 2, fill: '#fff' }}
                  activeDot={{ r: 4 }}
                />

                {/* Scrap Volume (Bar chart stacked or alongside is nice) */}
                <Bar 
                  yAxisId="left" 
                  dataKey="Refugo (kg)" 
                  fill="#fecdd3" 
                  radius={[2, 2, 0, 0]} 
                  maxBarSize={28}
                />

                {/* Scrap rate line on secondary right Y Axis */}
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey="Perda (%)" 
                  stroke="#e11d48" 
                  strokeWidth={3}
                  dot={{ r: 3, stroke: '#e11d48', strokeWidth: 2, fill: '#fff' }}
                  activeDot={{ r: 5 }}
                />

              </ComposedChart>
            ) : (
              <ComposedChart
                data={formattedChartData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis 
                  dataKey="monthName" 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }}
                  axisLine={{ stroke: '#f1f5f9' }}
                  tickLine={false}
                />
                
                <YAxis 
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  tickFormatter={(val) => val + '%'}
                  domain={[0, (dataMax: number) => Math.max(6, Math.ceil(dataMax + 1))]}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderRadius: '8px', 
                    border: 'none', 
                    color: '#ffffff',
                    fontSize: '11px',
                    padding: '8px 12px'
                  }}
                  formatter={(value: any, name: any) => [formatPercent(value), name]}
                  labelFormatter={(label) => `Mês: ${monthFullNames[label as string] || label}`}
                />
                
                <Legend 
                  verticalAlign="top" 
                  height={36} 
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}
                />

                {/* Loss rate percentage */}
                <Area 
                  type="monotone" 
                  dataKey="Perda (%)" 
                  fill="#ffe4e6" 
                  stroke="#f43f5e" 
                  strokeWidth={2.5}
                  dot={{ r: 3, stroke: '#f43f5e', strokeWidth: 2, fill: '#fff' }}
                  activeDot={{ r: 5 }}
                />

                {/* Suggested Limit Target of 3.0 % */}
                <Line 
                  type="monotone" 
                  dataKey="Meta Perda (%)" 
                  stroke="#94a3b8" 
                  strokeWidth={2} 
                  strokeDasharray="5 5" 
                  dot={false}
                  activeDot={false}
                />

              </ComposedChart>
            )}
          </ResponsiveContainer>
        )}
      </div>

      <div className="text-[10px] text-slate-400 border-t border-slate-100 pt-3 leading-relaxed">
        * <strong>Volume vs Perda:</strong> A área azul representa a produção conforme de boa qualidade, as colunas rosa mostram o refugo produzido (ambos no eixo esquerdo), e a linha vermelha exibe a variação percentual de refugo (no eixo direito).
      </div>
    </div>
  );
}
