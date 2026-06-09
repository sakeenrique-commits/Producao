import React, { useState } from 'react';
import { BarChart3, TrendingUp, PieChart, Info, HelpCircle } from 'lucide-react';
import { DepartmentData, MachineData } from '../types';
import { motion } from 'motion/react';

interface BIChartsProps {
  departments: DepartmentData[];
  machines: MachineData[];
  onSelectDepartment: (id: string) => void;
  onSelectMachine: (id: string) => void;
}

export default function BICharts({
  departments,
  machines,
  onSelectDepartment,
  onSelectMachine,
}: BIChartsProps) {
  const [chartTab, setChartTab] = useState<'volume' | 'loss' | 'scatter'>('volume');
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);

  const formatNumber = (num: number) => num.toLocaleString('pt-BR');

  // Let's take top 6 machines by production to keep charts legible
  const topMachines = [...machines]
    .sort((a, b) => b.production - a.production)
    .slice(0, 6);

  // SVG Chart Dimensions - Otimizados para rótulos rotacionados sem sobreposição
  const height = 260;
  const paddingLeft = 55;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 75; // Espaço reservado para as legendas inclinadas em diagonal

  return (
    <div id="bi_charts_container" className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 flex flex-col">
      {/* Chart Headers */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-5">
        <div>
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-600" />
            Análise Visual de Produtividade & Perdas
          </h3>
          <p className="text-xs text-slate-400">Gráficos interativos para cruzamento de dados de BI</p>
        </div>

        {/* Tab Switchers */}
        <div className="flex bg-slate-100 p-1 rounded-lg gap-1 self-stretch sm:self-auto">
          <button
            onClick={() => setChartTab('volume')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
              chartTab === 'volume'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Volume (kg)
          </button>
          <button
            onClick={() => setChartTab('loss')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
              chartTab === 'loss'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Índice de Perda
          </button>
          <button
            onClick={() => setChartTab('scatter')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
              chartTab === 'scatter'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Volume vs Perda
          </button>
        </div>
      </div>

      {/* Chart Canvas Area */}
      <div className="flex-1 min-h-[260px] flex flex-col justify-center">
        {chartTab === 'volume' && (
          <div className="space-y-6">
            <div className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-sky-500 rounded-sm inline-block" /> Produção Conforme
              <span className="w-2.5 h-2.5 bg-rose-500 rounded-sm inline-block ml-3" /> Refugo / Apara
            </div>

            {/* Custom pure SVG column chart for Departments */}
            <div className="relative w-full overflow-x-auto">
              <svg viewBox="0 0 600 280" className="w-full min-w-[500px] h-auto overflow-visible select-none">
                {/* Metas/Escala Dinâmica com IIFE para não vazar variáveis globais */}
                {(() => {
                  const maxVal = Math.max(...departments.map(d => d.production + d.refuse), 1000) * 1.1;
                  const usableHeight = height - paddingTop - paddingBottom;
                  const yStart = height - paddingBottom;

                  return (
                    <>
                      {/* Grid Lines */}
                      {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                        const yVal = paddingTop + ratio * usableHeight;
                        const displayValue = Math.round(maxVal - ratio * maxVal);
                        return (
                          <g key={idx}>
                            <line
                              x1={paddingLeft}
                              y1={yVal}
                              x2={600 - paddingRight}
                              y2={yVal}
                              stroke="#f1f5f9"
                              strokeWidth="1"
                            />
                            <text
                              x={paddingLeft - 8}
                              y={yVal + 4}
                              textAnchor="end"
                              className="font-mono text-[9px] fill-slate-400 font-semibold"
                            >
                              {formatNumber(displayValue)}
                            </text>
                          </g>
                        );
                      })}

                      {/* Bars */}
                      {departments.map((dept, idx) => {
                        const barCount = departments.length;
                        const sectionWidth = (600 - paddingLeft - paddingRight) / barCount;
                        // Ajusta a largura das barras dinamicamente dependendo da quantidade de itens
                        const barWidth = Math.max(10, Math.min(26, sectionWidth * 0.55));
                        const x = paddingLeft + idx * sectionWidth + (sectionWidth - barWidth) / 2;

                        const prodHeight = (dept.production / maxVal) * usableHeight;
                        const refuseHeight = ((dept.production + dept.refuse) / maxVal) * usableHeight;

                        const isHovered = hoveredBar === dept.id;

                        return (
                          <g
                            key={dept.id}
                            className="cursor-pointer"
                            onClick={() => onSelectDepartment(dept.id)}
                            onMouseEnter={() => setHoveredBar(dept.id)}
                            onMouseLeave={() => setHoveredBar(null)}
                          >
                            {/* Total stacked background shadow on hover */}
                            <rect
                              x={x - 4}
                              y={paddingTop - 5}
                              width={barWidth + 8}
                              height={usableHeight + 10}
                              rx={6}
                              className={`transition-colors duration-200 ${
                                isHovered ? 'fill-slate-50' : 'fill-transparent'
                              }`}
                            />

                            {/* Production Bar (Sky Blue) */}
                            <rect
                              x={x}
                              y={yStart - prodHeight}
                              width={barWidth}
                              height={Math.max(1.5, prodHeight)}
                              rx={3}
                              className="fill-sky-500 hover:fill-sky-600 transition-colors duration-150"
                            />

                            {/* Refuse Bar (Rose Red on top of production) */}
                            {dept.refuse > 0 && (
                              <rect
                                x={x}
                                y={yStart - refuseHeight}
                                width={barWidth}
                                height={Math.max(1.5, refuseHeight - prodHeight)}
                                rx={2}
                                className="fill-rose-500 hover:fill-rose-600 transition-colors duration-150"
                              />
                            )}

                            {/* X Label - Rotacionado a -35 graus para legibilidade perfeita */}
                            <text
                              x={x + barWidth / 2 - 2}
                              y={yStart + 12}
                              textAnchor="end"
                              transform={`rotate(-35, ${x + barWidth / 2 - 2}, ${yStart + 12})`}
                              className={`text-[8.5px] font-bold font-sans transition-colors ${
                                isHovered ? 'fill-sky-600' : 'fill-slate-500'
                              }`}
                            >
                              {dept.name.length > 20 ? `${dept.name.substring(0, 18)}...` : dept.name}
                            </text>
                            
                            {/* Tooltip detail hover status */}
                            {isHovered && (
                              <g>
                                <rect
                                  x={Math.max(10, Math.min(600 - 150, x - (130 - barWidth) / 2))}
                                  y={Math.max(5, yStart - refuseHeight - 45)}
                                  width={130}
                                  height={40}
                                  rx={4}
                                  fill="#0f172a"
                                  opacity={0.95}
                                />
                                <text
                                  x={Math.max(15, Math.min(600 - 145, x - (130 - barWidth) / 2) + 65)}
                                  y={Math.max(5, yStart - refuseHeight - 45) + 15}
                                  textAnchor="middle"
                                  fill="#ffffff"
                                  className="text-[9px] font-bold font-sans"
                                >
                                  Prod: {formatNumber(dept.production)} kg
                                </text>
                                <text
                                  x={Math.max(15, Math.min(600 - 145, x - (130 - barWidth) / 2) + 65)}
                                  y={Math.max(5, yStart - refuseHeight - 45) + 28}
                                  textAnchor="middle"
                                  fill="#fda4af"
                                  className="text-[9px] font-semibold font-sans"
                                >
                                  Refugo: {formatNumber(dept.refuse)} kg ({dept.lossPercentage}% perda)
                                </text>
                              </g>
                            )}
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
            </div>
            <div className="flex items-center gap-1.5 p-3 rounded-lg bg-sky-50 text-sky-800 text-xs">
              <Info className="w-4 h-4 shrink-0" />
              <span>Dica: Passe o mouse sobre as colunas para ver detalhes de refugo e clique para filtrar no painel geral.</span>
            </div>
          </div>
        )}

        {chartTab === 'loss' && (
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Desempenho de Perdas contra Meta do Setor (3,00%)</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left col: list of departments and their loss percentage with relative bars */}
              <div className="space-y-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Perda por Departamento</span>
                {departments.map((dept) => {
                  const limit = 3.00;
                  const isExceeded = dept.lossPercentage > limit;
                  return (
                    <div
                      key={dept.id}
                      className="p-2.5 rounded-lg border border-slate-50 hover:bg-slate-50 cursor-pointer"
                      onClick={() => onSelectDepartment(dept.id)}
                    >
                      <div className="flex justify-between items-center text-xs mb-1">
                        <span className="font-semibold text-slate-700">{dept.name}</span>
                        <span className={`font-mono font-bold ${isExceeded ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {dept.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full relative overflow-hidden">
                        {/* Meta Line indicator */}
                        <div className="absolute left-[30%] h-t-2 border-r-2 border-slate-400 border-dashed z-10 h-full" style={{ left: `${3 * 8}%` }} title="Meta limite de 3%" />
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${isExceeded ? 'bg-rose-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(100, (dept.lossPercentage / 12) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right col: Worst Loss Machines */}
              <div className="space-y-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gargalos Críticos (Maiores % de Perda)</span>
                {[...machines]
                  .sort((a, b) => b.lossPercentage - a.lossPercentage)
                  .slice(0, 4)
                  .map((mach) => (
                    <div
                      key={mach.id}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 bg-rose-50/20"
                      onClick={() => onSelectMachine(mach.id)}
                    >
                      <div className="min-w-0 pr-3">
                        <div className="text-xs font-bold text-slate-800 truncate">{mach.name}</div>
                        <div className="text-[10px] text-slate-400">Total processed: {formatNumber(mach.total)} kg</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono font-extrabold text-rose-600">
                          {mach.lossPercentage.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}%
                        </div>
                        <div className="text-[10px] text-rose-500 font-semibold">{formatNumber(mach.refuse)} kg refugo</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {chartTab === 'scatter' && (
          <div className="flex flex-col space-y-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              Este mapa de dispersão correlaciona o **Volume Total de Produção (X)** com a **Taxa de Desperdício (Y)** de cada ativo.
              A área delimitada em vermelho indica a zona crítica de alto refugo com baixo aproveitamento.
            </p>

            <div className="relative border-l border-b border-slate-200 mt-4 h-[200px] w-full flex items-end">
              {/* Y Axis grid ticks */}
              <div className="absolute left-1 top-2 text-[8px] font-mono font-black text-rose-500">ZOOM CRÍTICO DE PERDAS &gt; 4%</div>
              
              {/* Target Line of 3% loss */}
              <div className="absolute left-0 w-full border-t border-dashed border-rose-300 z-0 text-[8px] italic text-rose-400 pl-4" style={{ bottom: `${(3 / 12) * 100}%` }}>
                Meta máxima sugerida (3,00%)
              </div>

              {/* Scatter Points using pure CSS style placement */}
              {topMachines.map((mach) => {
                const xPct = Math.min(92, (mach.production / 20000) * 100);
                const yPct = Math.min(92, (mach.lossPercentage / 12) * 100);
                const isCritical = mach.lossPercentage > 3;

                return (
                  <motion.div
                    key={mach.id}
                    className="absolute cursor-pointer group"
                    style={{ left: `${xPct}%`, bottom: `${yPct}%` }}
                    onClick={() => onSelectMachine(mach.id)}
                    whileHover={{ scale: 1.3 }}
                  >
                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center opacity-90 transition-all ${
                      isCritical ? 'bg-rose-500 hover:bg-rose-600 ring-4 ring-rose-100' : 'bg-emerald-500 hover:bg-emerald-600 ring-4 ring-emerald-50'
                    }`}>
                      <span className="w-1.5 h-1.5 bg-white rounded-full" />
                    </div>

                    {/* Popover point */}
                    <div className="absolute bottom-5 left-1/2 transform -translate-x-1/2 bg-slate-900 text-white rounded text-[9px] font-bold p-1.5 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none z-20 shadow-md">
                      <div>{mach.name}</div>
                      <div>Prod: {formatNumber(mach.production)} kg</div>
                      <div className={isCritical ? 'text-rose-300' : 'text-emerald-300'}>Perda: {mach.lossPercentage}%</div>
                    </div>

                    <div className="absolute -bottom-4 translate-x-1/4 scale-75 text-[8px] font-mono text-slate-400 truncate w-14 font-semibold">
                      {mach.name.split(' ')[0]}
                    </div>
                  </motion.div>
                );
              })}
            </div>
            
            {/* Axis titles */}
            <div className="flex justify-between text-[10px] font-semibold text-slate-400 px-1 pt-1 font-sans">
              <span>Menor Produção (0 kg)</span>
              <span>Maior Produção (20.000+ kg) ➔</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
