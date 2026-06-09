import React, { useState, useMemo, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  Search, 
  Filter, 
  Download, 
  Bold, 
  Italic, 
  ChevronDown, 
  Sparkles, 
  Undo,
  Info,
  Check,
  BarChart,
  Grid,
  CheckSquare,
  HelpCircle
} from 'lucide-react';
import { DepartmentData, MachineData, OPData } from '../types';

interface ExcelSpreadsheetProps {
  departments: DepartmentData[];
  machines: MachineData[];
  opsProductive: OPData[];
  opsRefuse: OPData[];
  onSelectDepartment: (id: string) => void;
  onSelectMachine: (id: string) => void;
  activeFilter: { type: 'machine' | 'department'; id: string } | null;
  setActiveFilter: (filter: { type: 'machine' | 'department'; id: string } | null) => void;
  startDate: string;
  endDate: string;
}

type SheetTab = 'Fato_Departamento' | 'Fato_Maquina' | 'OPs_Analitico';

export default function ExcelSpreadsheet({
  departments,
  machines,
  opsProductive,
  opsRefuse,
  onSelectDepartment,
  onSelectMachine,
  activeFilter,
  setActiveFilter,
  startDate,
  endDate
}: ExcelSpreadsheetProps) {
  const [activeSheet, setActiveSheet] = useState<SheetTab>('Fato_Departamento');
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number; sheet: SheetTab } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [conditionalFormatting, setConditionalFormatting] = useState(true);
  const [tempFormulaBarText, setTempFormulaBarText] = useState('');
  
  // Custom interactive styles (applied directly in the browser live!)
  const [boldCells, setBoldCells] = useState<Record<string, boolean>>({});
  const [italicCells, setItalicCells] = useState<Record<string, boolean>>({});
  const [customFills, setCustomFills] = useState<Record<string, string>>({}); // cell coordinate -> bg color class
  const [activeColorPicker, setActiveColorPicker] = useState(false);

  // Quick Filters for the active sheet
  const [gridFilter, setGridFilter] = useState<'all' | 'high_loss' | 'zero_loss' | 'high_prod'>('all');

  // Format Helpers
  const formatValKg = (num: number) => Math.round(num).toLocaleString('pt-BR');
  const formatPercent = (num: number) => num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';

  // Sync index filters to parent state or vice-versa
  useEffect(() => {
    setSelectedCell(null);
    setSearchQuery('');
    setGridFilter('all');
  }, [activeSheet]);

  // Combined Ops dataset for OPs tab
  const allOps = useMemo(() => {
    // Merge productive and refuse, filter duplicates
    const seen = new Set<string>();
    const list: OPData[] = [];
    
    // Add all from productive
    opsProductive.forEach(op => {
      const key = `${op.opNumber}-${op.machineName}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(op);
      }
    });

    // Add all from refuse
    opsRefuse.forEach(op => {
      const key = `${op.opNumber}-${op.machineName}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(op);
      }
    });

    return list;
  }, [opsProductive, opsRefuse]);

  // 1. Filtered and sorted data for Fato_Departamento sheet
  const filteredDepartments = useMemo(() => {
    let result = [...departments];
    
    // Global filter sync
    if (activeFilter && activeFilter.type === 'department') {
      result = result.filter(d => d.id === activeFilter.id);
    }

    // Sheet specific column filter search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(d => d.name.toLowerCase().includes(q));
    }

    // Grid filter
    if (gridFilter === 'high_loss') {
      result = result.filter(d => d.lossPercentage > 3);
    } else if (gridFilter === 'zero_loss') {
      result = result.filter(d => d.lossPercentage === 0);
    } else if (gridFilter === 'high_prod') {
      result = result.filter(d => d.production > 15000);
    }

    return result;
  }, [departments, activeFilter, searchQuery, gridFilter]);

  // 2. Filtered and sorted data for Fato_Maquina sheet
  const filteredMachines = useMemo(() => {
    let result = [...machines];

    // Global filter sync
    if (activeFilter) {
      if (activeFilter.type === 'machine') {
        result = result.filter(m => m.id === activeFilter.id);
      } else if (activeFilter.type === 'department') {
        result = result.filter(m => m.departmentId === activeFilter.id);
      }
    }

    // Sheet specific column filter search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(m => m.name.toLowerCase().includes(q));
    }

    // Grid filter
    if (gridFilter === 'high_loss') {
      result = result.filter(m => m.lossPercentage > 3);
    } else if (gridFilter === 'zero_loss') {
      result = result.filter(m => m.lossPercentage === 0);
    } else if (gridFilter === 'high_prod') {
      result = result.filter(m => m.production > 10000);
    }

    return result;
  }, [machines, activeFilter, searchQuery, gridFilter]);

  // 3. Filtered and sorted data for OPs_Analitico sheet
  const filteredOps = useMemo(() => {
    let result = [...allOps];

    // Global filter sync
    if (activeFilter) {
      if (activeFilter.type === 'machine') {
        const mach = machines.find(m => m.id === activeFilter.id);
        if (mach) {
          result = result.filter(op => op.machineName.toUpperCase() === mach.name.toUpperCase());
        }
      } else if (activeFilter.type === 'department') {
        const dept = departments.find(d => d.id === activeFilter.id);
        if (dept) {
          // Soft match department name
          result = result.filter(op => op.departmentName.toLowerCase().includes(dept.name.toLowerCase().split(' ')[0]));
        }
      }
    }

    // Search query query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(op => 
        op.opNumber.toLowerCase().includes(q) || 
        op.machineName.toLowerCase().includes(q) || 
        op.departmentName.toLowerCase().includes(q)
      );
    }

    // Grid filter
    if (gridFilter === 'high_loss') {
      result = result.filter(op => op.lossPercentage > 5);
    } else if (gridFilter === 'zero_loss') {
      result = result.filter(op => op.lossPercentage <= 0.5);
    } else if (gridFilter === 'high_prod') {
      result = result.filter(op => op.production > 5000);
    }

    return result;
  }, [allOps, activeFilter, searchQuery, gridFilter, machines, departments]);

  // Column definitions per sheet (header labels + alignment)
  const columns = useMemo(() => {
    switch (activeSheet) {
      case 'Fato_Departamento':
        return [
          { letter: 'A', name: 'DEPARTAMENTO / SETOR', key: 'name', align: 'left', width: 'w-48' },
          { letter: 'B', name: 'PRODUÇÃO LÍQUIDA (kg)', key: 'production', align: 'right', width: 'w-40' },
          { letter: 'C', name: 'REFUGO (kg)', key: 'refuse', align: 'right', width: 'w-32' },
          { letter: 'D', name: 'PESO TOTAL (kg)', key: 'total', align: 'right', width: 'w-36' },
          { letter: 'E', name: 'PERDA %', key: 'lossPercentage', align: 'right', width: 'w-32' },
          { letter: 'F', name: 'QTD OPs VINCULADAS', key: 'ops_count', align: 'right', width: 'w-36' }
        ];
      case 'Fato_Maquina':
        return [
          { letter: 'A', name: 'ATIVO / MÁQUINA', key: 'name', align: 'left', width: 'w-44' },
          { letter: 'B', name: 'SETOR RESPONSÁVEL', key: 'department', align: 'left', width: 'w-36' },
          { letter: 'C', name: 'PROD. LÍQUIDA (kg)', key: 'production', align: 'right', width: 'w-36' },
          { letter: 'D', name: 'REFUGO GERAL (kg)', key: 'refuse', align: 'right', width: 'w-36' },
          { letter: 'E', name: 'PESO BRUTO (kg)', key: 'total', align: 'right', width: 'w-36' },
          { letter: 'F', name: 'PERDA % DE ATIVO', key: 'lossPercentage', align: 'right', width: 'w-36' },
          { letter: 'G', name: 'HORAS PARADO (h)', key: 'stoppedTimeHours', align: 'right', width: 'w-32' },
          { letter: 'H', name: 'HORAS TRABALHADO (h)', key: 'workedTimeHours', align: 'right', width: 'w-36' },
          { letter: 'I', name: 'QTD DE PARADAS', key: 'stopsCount', align: 'right', width: 'w-32' }
        ];
      case 'OPs_Analitico':
        return [
          { letter: 'A', name: 'NUMERAÇÃO DA OP', key: 'opNumber', align: 'left', width: 'w-36' },
          { letter: 'B', name: 'MÁQUINA EM OPERAÇÃO', key: 'machineName', align: 'left', width: 'w-44' },
          { letter: 'C', name: 'NOME DO DEPARTAMENTO', key: 'departmentName', align: 'left', width: 'w-44' },
          { letter: 'D', name: 'PRODUÇÃO LÍQUIDA (kg)', key: 'production', align: 'right', width: 'w-40' },
          { letter: 'E', name: 'REFUGO PRODUZIDO (kg)', key: 'refuse', align: 'right', width: 'w-40' },
          { letter: 'F', name: 'PESO TOTAL PROCESSADO (kg)', key: 'total', align: 'right', width: 'w-44' },
          { letter: 'G', name: 'INDICADOR % PERDA', key: 'lossPercentage', align: 'right', width: 'w-32' },
          { letter: 'H', name: 'DATA DO APONTAMENTO', key: 'date', align: 'center', width: 'w-36' }
        ];
    }
  }, [activeSheet]);

  // Cell key coordinate helper
  const getCellCoordString = (colIdx: number, rowIdx: number) => {
    const colLetter = columns[colIdx]?.letter || '?';
    const rowNumber = rowIdx + 1;
    return `${activeSheet}-${colLetter}${rowNumber}`;
  };

  // Convert raw row cell value to plain text
  const getCellValue = (item: any, colKey: string) => {
    if (colKey === 'department') {
      const deptId = item.departmentId;
      const dept = departments.find(d => d.id === deptId);
      return dept ? dept.name : 'Outros';
    }
    if (colKey === 'ops_count') {
      return item.ops ? item.ops.length : 0;
    }
    return item[colKey];
  };

  // Format Cell Visual Value
  const getCellFormattedValue = (value: any, colKey: string) => {
    if (value === undefined || value === null) return '';
    if (typeof value === 'number') {
      if (colKey === 'lossPercentage') return formatPercent(value);
      if (colKey === 'stoppedTimeHours' || colKey === 'workedTimeHours') {
        return value.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + 'h';
      }
      return formatValKg(value);
    }
    return String(value);
  };

  // Cell interactions & cell style modifications
  const handleCellClick = (rowIdx: number, colIdx: number) => {
    setSelectedCell({ row: rowIdx, col: colIdx, sheet: activeSheet });
    
    // Put current visual cell value in the formula bar mimicking real Excel
    const item = getActiveSheetData()[rowIdx];
    if (item) {
      const colKey = columns[colIdx].key;
      const val = getCellValue(item, colKey);
      setTempFormulaBarText(getCellFormattedValue(val, colKey));
    }
  };

  const toggleBoldOnSelected = () => {
    if (!selectedCell) return;
    const cellKey = getCellCoordString(selectedCell.col, selectedCell.row);
    setBoldCells(prev => ({ ...prev, [cellKey]: !prev[cellKey] }));
  };

  const toggleItalicOnSelected = () => {
    if (!selectedCell) return;
    const cellKey = getCellCoordString(selectedCell.col, selectedCell.row);
    setItalicCells(prev => ({ ...prev, [cellKey]: !prev[cellKey] }));
  };

  const fillSelectedCell = (colorClass: string) => {
    if (!selectedCell) return;
    const cellKey = getCellCoordString(selectedCell.col, selectedCell.row);
    setCustomFills(prev => ({ ...prev, [cellKey]: colorClass }));
    setActiveColorPicker(false);
  };

  const resetCellFormatting = () => {
    setBoldCells({});
    setItalicCells({});
    setCustomFills({});
  };

  // Get active dataset for current sheet
  const getActiveSheetData = () => {
    switch (activeSheet) {
      case 'Fato_Departamento':
        return filteredDepartments;
      case 'Fato_Maquina':
        return filteredMachines;
      case 'OPs_Analitico':
        return filteredOps;
    }
  };

  // Excel bottom Status Bar Calculator
  const selectedCellCoords = useMemo(() => {
    if (!selectedCell) return null;
    const colLetter = columns[selectedCell.col]?.letter || '';
    return `${colLetter}${selectedCell.row + 1}`;
  }, [selectedCell, columns]);

  const spreadsheetStats = useMemo(() => {
    const data = getActiveSheetData();
    if (!data || data.length === 0) return { count: 0, sumProd: 0, sumRef: 0, avgLoss: 0 };
    
    const count = data.length;
    const sumProd = data.reduce((acc, curr) => acc + (curr.production || 0), 0);
    const sumRef = data.reduce((acc, curr) => acc + (curr.refuse || 0), 0);
    
    const totalWeight = sumProd + sumRef;
    const avgLoss = totalWeight > 0 ? (sumRef / totalWeight) * 100 : 0;

    return {
      count,
      sumProd,
      sumRef,
      avgLoss
    };
  }, [filteredDepartments, filteredMachines, filteredOps, activeSheet]);

  // Export current active spreadsheet sheet helper
  const exportActiveSheet = () => {
    const data = getActiveSheetData();
    const headers = columns.map(c => c.name);
    
    let csv = "\uFEFF"; // BOM
    csv += `PLANILHA CORPORATIVA - FERROSIDER (${activeSheet.toUpperCase()})\n`;
    csv += `Periodo de Apontamento: ${startDate.split("-").reverse().join("/")} ate ${endDate.split("-").reverse().join("/")}\n\n`;
    csv += headers.join(";") + "\n";

    data.forEach((item: any) => {
      const rowArr = columns.map(col => {
        const val = getCellValue(item, col.key);
        if (typeof val === 'number') {
          if (col.key === 'lossPercentage') return val.toFixed(2).replace('.', ',') + '%';
          return val.toFixed(0);
        }
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      csv += rowArr.join(";") + "\n";
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `excel_${activeSheet}_${startDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-md flex flex-col overflow-hidden max-w-full font-sans">
      
      {/* 1. MS Excel Style Menu and Ribbon */}
      <div className="bg-slate-50 border-b border-slate-200 p-2.5 flex flex-wrap items-center justify-between gap-3 text-xs select-none">
        
        {/* Left Side: File/Actions and Formatting bar */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Logo badge with real sheet context */}
          <div className="flex items-center gap-1.5 bg-emerald-700 text-white font-bold px-2.5 py-1 rounded shadow-xs">
            <FileSpreadsheet className="w-4 h-4" />
            <span className="tracking-wide">Ferrosider Planilhas</span>
          </div>

          <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

          {/* Core styling actions mimicking top ribbon bar */}
          <div className="bg-white border border-slate-200 rounded-md p-1 flex items-center gap-0.5 shadow-2xs">
            <button
              onClick={toggleBoldOnSelected}
              disabled={!selectedCell}
              title="Negrito (Ctrl+B)"
              className={`p-1.5 rounded transition-all ${
                selectedCell && boldCells[getCellCoordString(selectedCell.col, selectedCell.row)]
                  ? 'bg-emerald-100 text-emerald-800 font-black'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-transparent'
              }`}
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={toggleItalicOnSelected}
              disabled={!selectedCell}
              title="Itálico (Ctrl+I)"
              className={`p-1.5 rounded transition-all ${
                selectedCell && italicCells[getCellCoordString(selectedCell.col, selectedCell.row)]
                  ? 'bg-emerald-100 text-emerald-800 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-transparent'
              }`}
            >
              <Italic className="w-3.5 h-3.5" />
            </button>

            {/* Custom Background Color bucket selection */}
            <div className="relative">
              <button
                onClick={() => setActiveColorPicker(!activeColorPicker)}
                disabled={!selectedCell}
                title="Cor de Fundo da Linha/Célula"
                className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-0.5 disabled:opacity-40 disabled:hover:bg-transparent"
              >
                <div className="w-3.5 h-3.5 border border-slate-350 rounded bg-amber-200 shadow-2xs shrink-0" />
                <ChevronDown className="w-2.5 h-2.5 opacity-60" />
              </button>

              {activeColorPicker && selectedCell && (
                <div className="absolute left-0 mt-1.5 bg-white border border-slate-200 rounded-lg p-2 shadow-xl z-20 grid grid-cols-4 gap-1.5 w-36">
                  <button onClick={() => fillSelectedCell('bg-rose-50 text-rose-800 border-rose-200')} className="w-6 h-6 rounded bg-rose-50 border border-rose-200 hover:scale-105" title="Alerta de perda" />
                  <button onClick={() => fillSelectedCell('bg-emerald-50 text-emerald-850 border-emerald-200')} className="w-6 h-6 rounded bg-emerald-50 border border-emerald-200 hover:scale-105" title="Meta ideal" />
                  <button onClick={() => fillSelectedCell('bg-sky-50 text-sky-800 border-sky-200')} className="w-6 h-6 rounded bg-sky-50 border border-sky-200 hover:scale-105" title="Foco" />
                  <button onClick={() => fillSelectedCell('bg-amber-50 text-amber-800 border-amber-200')} className="w-6 h-6 rounded bg-amber-50 border border-amber-200 hover:scale-105" title="Atenção" />
                  <button onClick={() => fillSelectedCell('')} className="col-span-4 text-[10px] text-slate-500 hover:text-slate-900 text-center py-1 bg-slate-50 border border-slate-150 rounded" title="Sem preenchimento">
                    Limpar
                  </button>
                </div>
              )}
            </div>

            {/* Reset custom cell changes */}
            {(Object.keys(boldCells).length > 0 || Object.keys(customFills).length > 0) && (
              <button
                onClick={resetCellFormatting}
                className="p-1 px-2 text-[10px] text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 md:inline-flex rounded font-semibold items-center gap-1 transition-colors"
                title="Desfazer marcas visuais"
              >
                <Undo className="w-3 h-3" /> Limpar Estilos
              </button>
            )}
          </div>

          {/* Conditional format rule flag button */}
          <button
            onClick={() => setConditionalFormatting(!conditionalFormatting)}
            className={`p-1.5 px-2.5 rounded-md border font-semibold inline-flex items-center gap-1 transition-all shadow-2xs ${
              conditionalFormatting
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Formatação Condicional</span>
            <span className="bg-emerald-600 text-white font-mono text-[9px] px-1 py-0.2 rounded font-black sm:inline hidden">ATIVO</span>
          </button>
        </div>

        {/* Right Side: Quick Filters and active Excel Export */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick Filters */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 max-w-full overflow-x-auto shadow-2xs text-[11px] font-medium text-slate-650">
            <button
              onClick={() => setGridFilter('all')}
              className={`px-2 py-1 rounded-md transition-all ${gridFilter === 'all' ? 'bg-slate-900 text-white font-bold' : 'hover:text-slate-900'}`}
            >
              Filtro: Tudo
            </button>
            <button
              onClick={() => setGridFilter('high_loss')}
              className={`px-2 py-1 rounded-md transition-all flex items-center gap-0.5 ${gridFilter === 'high_loss' ? 'bg-rose-600 text-white font-bold' : 'hover:text-rose-700'}`}
              title="Perda maior do que o aceitável (3,0% ou 5,0%)"
            >
              Perda Crítica
            </button>
            <button
              onClick={() => setGridFilter('zero_loss')}
              className={`px-2 py-1 rounded-md transition-all flex items-center gap-0.5 ${gridFilter === 'zero_loss' ? 'bg-emerald-600 text-white font-bold' : 'hover:text-emerald-700'}`}
              title="Meta ideal 0% ou até 0.5%"
            >
              Eficiência Máxima
            </button>
          </div>

          <button
            onClick={exportActiveSheet}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-all active:scale-95 shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Folha</span>
          </button>
        </div>
      </div>

      {/* 2. Interactive Excel Formula Bar */}
      <div className="bg-slate-50 border-b border-slate-200 px-3 py-1.5 flex items-center gap-2 select-none text-xs">
        {/* Cell Coordinates Box */}
        <div className="bg-white border border-slate-300 font-mono font-bold text-slate-800 rounded px-2.5 py-1 text-center min-w-[50px] shadow-2xs select-none">
          {selectedCellCoords || 'A1'}
        </div>

        <div className="h-4 w-px bg-slate-300" />

        {/* Math fx icon indicator */}
        <div className="font-mono italic text-emerald-700 font-black text-sm px-1.5 select-none" title="Fórmula / Valor">
          fx
        </div>

        {/* Cell Value / Math formula simulation line */}
        <div className="flex-1 bg-white border border-slate-300 rounded px-3 py-1 font-mono text-xs text-slate-700 select-all overflow-hidden whitespace-nowrap text-ellipsis flex items-center justify-between gap-2 shadow-2xs">
          <span>
            {selectedCell ? (
              tempFormulaBarText
            ) : (
              <span className="text-slate-400 italic">Selecione qualquer célula para inspecionar, colorir ou formatar</span>
            )}
          </span>
          {selectedCell && (
            <span className="text-[10px] text-slate-400 bg-slate-50 border border-slate-150 px-1 py-0.2 rounded font-sans pr-1">
              Fórmula simulada: =CÉLULA("{selectedCellCoords}")
            </span>
          )}
        </div>

        {/* Sheet Quick Search Component */}
        <div className="relative w-44 md:w-52 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar nesta planilha..."
            className="w-full bg-white border border-slate-300 rounded pl-8 pr-6 py-1 text-xs focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 shadow-2xs font-sans"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-650 p-1 rounded-full hover:bg-slate-100"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* 3. The Main Interactive Spreadsheet Scrollable Grid Frame */}
      <div className="overflow-x-auto w-full max-h-[480px] bg-slate-100 relative shadow-inner">
        <table className="w-full border-separate border-spacing-0 table-fixed select-text">
          
          {/* Header Column Letters row (MS Excel coordinates - Col A, B, C...) */}
          <thead>
            <tr className="bg-slate-200">
              {/* Row index coordinate label column */}
              <th className="w-10 bg-slate-100 border-r border-b border-slate-300 text-slate-500 font-mono text-[9px] font-bold text-center sticky left-0 z-10 select-none">
                #
              </th>
              {columns.map((col, cIdx) => (
                <th
                  key={`coord-${col.letter}`}
                  className={`${col.width} bg-slate-150 border-r border-b border-slate-300 text-slate-600 font-mono text-[10px] font-bold py-1 px-2 text-center sticky top-0 z-10 shadow-2xs select-none`}
                >
                  <div className="flex items-center justify-between">
                    <span className="w-full text-center text-slate-800">{col.letter}</span>
                  </div>
                </th>
              ))}
            </tr>

            {/* Human Readable Attribute Labels Row */}
            <tr className="bg-slate-50">
              <th className="w-10 bg-slate-100 border-r border-b border-slate-300 sticky left-0 z-10 border-t border-slate-300" />
              {columns.map((col, cIdx) => (
                <th
                  key={`label-${col.name}`}
                  className={`${col.width} bg-slate-50 border-r border-b border-slate-250 text-slate-700 font-bold uppercase tracking-wider text-[9px] font-sans py-2 px-2 text-${col.align} sticky top-[22px] z-10 border-t border-slate-300`}
                >
                  {col.name}
                </th>
              ))}
            </tr>
          </thead>

          {/* Records Row body with Excel coordinates cells */}
          <tbody className="bg-white">
            {getActiveSheetData().length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-12 text-center text-xs text-slate-400 bg-white">
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <Info className="w-6 h-6 text-slate-300" />
                    <span className="font-semibold">Nenhum registro encontrado</span>
                    <span>Modifique os filtros rápidos ou verifique se as datas da busca possuem apontamento.</span>
                  </div>
                </td>
              </tr>
            ) : (
              getActiveSheetData().map((item, rIdx) => {
                const cellNum = rIdx + 1;
                
                // Determine row focus if selected
                const isRowSelected = selectedCell?.row === rIdx && selectedCell?.sheet === activeSheet;

                return (
                  <tr
                    key={`row-${rIdx}`}
                    className={`hover:bg-slate-50/50 transition-colors ${isRowSelected ? 'bg-sky-50/30' : ''}`}
                  >
                    {/* Row Index Indicator Cell */}
                    <td className="bg-slate-100 border-r border-b border-slate-300 font-mono text-[10px] text-slate-500 font-bold text-center py-2 px-1 sticky left-0 z-10 select-none shadow-3xs">
                      {cellNum}
                    </td>

                    {/* Columns Cells */}
                    {columns.map((col, cIdx) => {
                      const value = getCellValue(item, col.key);
                      const formatted = getCellFormattedValue(value, col.key);
                      const coordKey = getCellCoordString(cIdx, rIdx);

                      // Interactive styles
                      const isBold = boldCells[coordKey] || false;
                      const isItalic = italicCells[coordKey] || false;
                      const customCellFill = customFills[coordKey] || '';

                      // Formula Bar / Selection Highlight
                      const isCellSelected = selectedCell?.row === rIdx && selectedCell?.col === cIdx && selectedCell?.sheet === activeSheet;

                      // 1. Conditional Formatting styles (Excel Highlight Perda )
                      let conditionalStyleClass = '';
                      if (conditionalFormatting) {
                        if (col.key === 'lossPercentage' && typeof value === 'number') {
                          if (value > 3.0) {
                            conditionalStyleClass = 'bg-rose-50 text-rose-800 font-bold';
                          } else if (value === 0.0) {
                            conditionalStyleClass = 'bg-emerald-50 text-emerald-800 font-medium';
                          } else if (value < 1.5) {
                            conditionalStyleClass = 'bg-emerald-50/40 text-emerald-700 font-semibold';
                          }
                        }
                        if (col.key === 'refuse' && typeof value === 'number' && value > 140) {
                          conditionalStyleClass = 'text-rose-600 font-semibold';
                        }
                      }

                      // Click row triggers specific filters if it's primary text cell
                      const isInteractiveText = cIdx === 0;

                      return (
                        <td
                          key={`cell-${rIdx}-${cIdx}`}
                          onClick={() => handleCellClick(rIdx, cIdx)}
                          onDoubleClick={() => {
                            if (col.key === 'name') {
                              if (activeSheet === 'Fato_Departamento') {
                                onSelectDepartment(item.id);
                              } else if (activeSheet === 'Fato_Maquina') {
                                onSelectMachine(item.id);
                              }
                            }
                          }}
                          className={`border-r border-b border-slate-205 py-2 px-2.5 font-mono text-xs select-all text-${col.align} relative cursor-pointer font-sans transition-all ${
                            isCellSelected 
                              ? 'ring-2 ring-emerald-600 ring-inset bg-emerald-50/10 z-10 shadow-sm' 
                              : ''
                          } ${customCellFill || conditionalStyleClass}`}
                          title={`${col.letter}${cellNum}: ${formatted}`}
                        >
                          {/* Render dynamic inline markers/indicators based on cell data */}
                          {isInteractiveText ? (
                            <span 
                              className={`text-[11px] font-bold text-slate-800 hover:text-emerald-700 cursor-pointer transition-colors block text-left font-sans ${
                                isBold ? 'font-black' : ''
                              } ${isItalic ? 'italic' : ''}`}
                            >
                              {formatted}
                            </span>
                          ) : (
                            <span 
                              className={`text-[11px] font-mono select-all ${
                                isBold ? 'font-bold text-slate-900 text-xs' : 'text-slate-650'
                              } ${isItalic ? 'italic' : ''}`}
                            >
                              {formatted}
                            </span>
                          )}

                          {/* Excel Selected Cell square visual fill-handle anchor marker */}
                          {isCellSelected && (
                            <div className="absolute right-0 bottom-0 w-1.5 h-1.5 bg-emerald-700 border border-white z-15 shadow-2xs" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 4. Real MS Excel Tab Bar Controls at the Bottom */}
      <div className="bg-slate-100 border-t border-slate-200 px-3 py-1 bg-gradient-to-r from-slate-50 to-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 overflow-x-auto select-none">
        
        {/* Workbook Sheets tab strip selector */}
        <div className="flex items-center gap-1 overflow-x-auto shrink-0 py-0.5 scrollbar-none">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pr-1.5 select-none hidden md:inline">
            Planilhas Ativas:
          </span>
          
          <button
            onClick={() => setActiveSheet('Fato_Departamento')}
            className={`px-3 py-1 rounded-t-lg transition-all border border-b-0 text-[11px] font-bold tracking-wide shadow-wrap flex items-center gap-1.5 shrink-0 ${
              activeSheet === 'Fato_Departamento'
                ? 'bg-white text-emerald-800 font-extrabold border-slate-205 border-t-2 border-t-emerald-600 scale-102 translate-y-[1px] z-10'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200 hover:text-slate-800'
            }`}
          >
            <span className="text-xs">📊</span>
            <span>Fato_Departamento</span>
          </button>

          <button
            onClick={() => setActiveSheet('Fato_Maquina')}
            className={`px-3 py-1 rounded-t-lg transition-all border border-b-0 text-[11px] font-bold tracking-wide shadow-wrap flex items-center gap-1.5 shrink-0 ${
              activeSheet === 'Fato_Maquina'
                ? 'bg-white text-emerald-800 font-extrabold border-slate-250 border-t-2 border-t-emerald-600 scale-102 translate-y-[1px] z-10'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200 hover:text-slate-800'
            }`}
          >
            <span className="text-xs">⚙️</span>
            <span>Fato_Maquina</span>
          </button>

          <button
            onClick={() => setActiveSheet('OPs_Analitico')}
            className={`px-3 py-1 rounded-t-lg transition-all border border-b-0 text-[11px] font-bold tracking-wide shadow-wrap flex items-center gap-1.5 shrink-0 ${
              activeSheet === 'OPs_Analitico'
                ? 'bg-white text-emerald-800 font-extrabold border-slate-250 border-t-2 border-t-emerald-600 scale-102 translate-y-[1px] z-10'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200 hover:text-slate-800'
            }`}
          >
            <span className="text-xs">📄</span>
            <span>OPs_Analitico_Geral</span>
          </button>
        </div>

        {/* Real-time calculated Excel status bar indicators */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-mono text-slate-500 font-medium select-none text-right justify-end md:w-auto w-full border-t sm:border-t-0 border-slate-200 pt-1 sm:pt-0">
          <div>
            REGISTROS: <span className="font-bold text-slate-800">{spreadsheetStats.count}</span>
          </div>
          <div className="w-px h-3 bg-slate-300 hidden sm:block" />
          <div>
            SOMA PROD.: <span className="font-bold text-slate-800">{formatValKg(spreadsheetStats.sumProd)} kg</span>
          </div>
          <div className="w-px h-3 bg-slate-300 hidden sm:block" />
          <div>
            SOMA REFUGO: <span className="font-bold text-rose-600">{formatValKg(spreadsheetStats.sumRef)} kg</span>
          </div>
          <div className="w-px h-3 bg-slate-300 hidden sm:block" />
          <div>
            MÉDIA PERDA: <span className={`font-bold px-1 py-0.2 rounded ${spreadsheetStats.avgLoss > 3 ? 'bg-rose-100 text-rose-800 font-extrabold' : 'text-slate-800 font-bold'}`}>{formatPercent(spreadsheetStats.avgLoss)}</span>
          </div>
        </div>
      </div>

      {/* 5. Helpful Tutorial Instruction Banner inside sheets */}
      <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 flex items-center justify-between text-[10px] text-slate-400 font-sans tracking-wide">
        <span className="flex items-center gap-1">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>Dica de Navegação: Clique nas abas de planilha acima para navegar. Dê <strong>duplo clique rápido</strong> no nome do setor/máquina na Coluna A para isolar filtros!</span>
        </span>
        <span className="font-semibold text-slate-400 hidden sm:inline">Status: Pronto</span>
      </div>

    </div>
  );
}
