import React from 'react';
import { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';

interface MetricCardProps {
  id: string;
  title: string;
  value: string;
  unit?: string;
  icon: LucideIcon;
  iconBgColor?: string; // Optativo se usarmos ícone limpo
  iconColor: string;
  borderColor?: string;
  subValue?: string;
  isNegativeTrend?: boolean;
  isPositiveTrend?: boolean;
}

export default function MetricCard({
  id,
  title,
  value,
  unit = '',
  icon: Icon,
  iconColor,
  borderColor = 'border-slate-100',
  subValue,
  isNegativeTrend,
  isPositiveTrend
}: MetricCardProps) {
  // Dynamic scaling to prevent text overflow for large indicators
  const getValueSizeClass = (val: string) => {
    const len = val.length;
    if (len > 15) return 'text-base md:text-lg font-black';
    if (len > 12) return 'text-lg md:text-xl font-black';
    if (len > 9) return 'text-xl md:text-2xl font-black';
    return 'text-2xl md:text-3xl font-black';
  };

  return (
    <motion.div
      id={id}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`bg-white rounded-xl p-5 border ${borderColor} shadow-xs flex items-center gap-4 hover:shadow-md transition-all duration-300 min-h-[120px]`}
    >
      {/* Ícone proeminente na esquerda igual ao print */}
      <div className="flex items-center justify-center shrink-0">
        <Icon className={`w-12 h-12 stroke-[2] ${iconColor}`} />
      </div>

      {/* Conteúdo de Texto à direita */}
      <div className="flex-1 min-w-0 flex flex-col items-start justify-center text-left">
        <span className="text-[11px] font-display font-extrabold text-blue-950 uppercase tracking-wide block mb-1 truncate w-full">
          {title}
        </span>
        <div className="flex items-baseline gap-1 flex-wrap justify-start">
          <span className={`${getValueSizeClass(value)} text-slate-900 font-sans tracking-tight leading-tight`}>
            {value}
          </span>
          {unit && (
            <span className="text-[10px] font-bold text-slate-500 uppercase shrink-0">
              {unit}
            </span>
          )}
        </div>
        
        {subValue && (
          <div className="mt-1 flex items-center justify-start">
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${
              isNegativeTrend ? 'text-rose-600' :
              isPositiveTrend ? 'text-emerald-600' : 'text-slate-400'
            }`}>
              {subValue}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

