# Códigos DAX para Power BI (HTML Content Visual)

Este repositório contém todo o código visual desenvolvido no projeto pronto para ser colado diretamente em medidas DAX no seu **Power BI**, utilizando o visual personalizado **HTML Content** (disponível gratuitamente no AppSource da Microsoft). 

Todos os códigos foram **corrigidos e validados contra erros de sintaxe** (incluindo escape correto de aspas duplas de strings `""` e substituição de palavras reservadas como `Rows` por variáveis seguras).

---

## 📌 Índice de Códigos

1. [Medida 1: Planilha de Produção por Departamento](#1-planilha-de-produção-por-departamento)
2. [Medida 2: Planilha de Produção por Máquina / Ativo](#2-planilha-de-produção-por-máquina--ativo)
3. [Medida 3: TOP 10 OPs - Maior Produtividade](#3-top-10-ops---maior-produtividade)
4. [Medida 4: TOP 10 OPs - Maior Refugo (% Perda)](#4-top-10-ops---maior-refugo-perda)
5. [Medida 5: Painel Superior com KPIs Excel (Cards Corporativos)](#5-painel-superior-com-kpis-excel-cards-corporativos)

---

### 1. Planilha de Produção por Departamento
**Nome da Medida Sugerida:** `Planilha_Departamento_HTML`  
**Onde criar:** Tabela `Fato_Departamento`

```dax
Planilha_Departamento_HTML = 
-- =========================================================================
-- MEDIDA DAX - PRODUÇÃO POR DEPARTAMENTO (ESTILO EXCEL CORPORATIVO)
-- =========================================================================
VAR _HeaderStyle = "style='background-color: #107c41; color: white; border: 1px solid #d0d0d0; padding: 8px 12px; font-family: Segoe UI, sans-serif; font-size: 11px; text-align: center; font-weight: bold;'"
VAR _LetterStyle = "style='background-color: #f3f3f3; color: #555555; border: 1px solid #d0d0d0; padding: 4px; font-family: Consolas, monospace; font-size: 10px; text-align: center; font-weight: bold;'"
VAR _IndexStyle = "style='background-color: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; padding: 6px; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; text-align: center; font-style: italic;'"

-- Estilos padrão de células
VAR _CellDeptStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Segoe UI, sans-serif; font-size: 11px; font-weight: bold; color: #1e293b; text-align: left;'"
VAR _CellOpsStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 10px; color: #475569; text-align: left; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;'"
VAR _CellNumberStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; color: #334155; text-align: right;'"

-- Cálculos Globais de Rodapé
VAR _TotalProd = SUM(Fato_Departamento[Produção (kg)])
VAR _TotalRef = SUM(Fato_Departamento[Refugo (kg)])
VAR _TotalGeral = SUM(Fato_Departamento[Total Processado (kg)])
VAR _TotalPerda = DIVIDE(_TotalRef, _TotalGeral, 0)
VAR _TotalRegistros = COUNTROWS(VALUES(Fato_Departamento[Departamento]))

-- Geração das Linhas da Planilha
VAR _LinhasTabela = 
    CONCATENATEX(
        VALUES(Fato_Departamento[Departamento]),
        VAR _Dept = Fato_Departamento[Departamento]
        
        -- Cálculos locais para a linha deste setor específico
        VAR _ProdVal = CALCULATE(SUM(Fato_Departamento[Produção (kg)]), Fato_Departamento[Departamento] = _Dept)
        VAR _RefVal = CALCULATE(SUM(Fato_Departamento[Refugo (kg)]), Fato_Departamento[Departamento] = _Dept)
        VAR _TotalVal = CALCULATE(SUM(Fato_Departamento[Total Processado (kg)]), Fato_Departamento[Departamento] = _Dept)
        VAR _PerdaVal = DIVIDE(_RefVal, _TotalVal, 0)
        
        -- OPs Consolidadas (concatenando as OPs únicas vinculadas a este setor se aplicável)
        VAR _Ops = CALCULATE(SELECTEDVALUE(Fato_Departamento[OPs Consolidadas], CONCATENATEX(VALUES(Fato_Departamento[OPs Consolidadas]), Fato_Departamento[OPs Consolidadas], ", ")), Fato_Departamento[Departamento] = _Dept)
        
        -- Seqüência numérica
        VAR _SeqVal = RANKX(ALLSELECTED(Fato_Departamento[Departamento]), Fato_Departamento[Departamento], _Dept, ASC)
        
        -- Formatação Condicional baseada na Perda %
        VAR _PerdaColorBg = 
            IF(_PerdaVal > 0.03, "background-color: #fee2e2; color: #991b1b; font-weight: bold;", 
            IF(_PerdaVal = 0, "background-color: #ecfdf5; color: #065f46; font-weight: bold;",
            IF(_PerdaVal < 0.015, "background-color: #f0fdf4; color: #166534;",
            "background-color: #ffffff; color: #1e293b;")))
            
        VAR _CellPerdaStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; text-align: right; " & _PerdaColorBg & "'"
        
        RETURN
            "<tr>" & 
                "<td " & _IndexStyle & ">" & FORMAT(_SeqVal, "0") & "</td>" & 
                "<td " & _CellDeptStyle & ">" & _Dept & "</td>" & 
                "<td " & _CellOpsStyle & ">" & _Ops & "</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_ProdVal, "#,##0") & " kg</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_RefVal, "#,##0") & " kg</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_TotalVal, "#,##0") & " kg</td>" & 
                "<td " & _CellPerdaStyle & ">" & FORMAT(_PerdaVal, "0.00%") & "</td>" & 
            "</tr>",
        ""
    )

VAR _HtmlFinal = 
    "<div style='font-family: Segoe UI, sans-serif; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.06); overflow: hidden;'>" & 
        -- Ribbon Visual Superior do Excel
        "<div style='background-color: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between;'>" & 
            "<div style='display: flex; align-items: center; gap: 8px;'>" & 
                "<div style='background-color: #107c41; color: white; font-weight: bold; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-family: Segoe UI, sans-serif;'>EXCEL CONTEÚDO</div>" & 
                "<strong style='font-size: 13px; color: #334155;'>Fato_Departamento.xlsx</strong>" & 
            "</div>" & 
            "<div style='font-size: 11px; color: #107c41; font-weight: bold; display: flex; align-items: center; gap: 4px;'>" & 
                "<span style='display: inline-block; width: 8px; height: 8px; background-color: #107c41; border-radius: 50%;'></span> Sincronizado dinamicamente" & 
            "</div>" & 
        "</div>" & 
        
        -- Formula Bar
        "<div style='background-color: #f1f5f9; border-bottom: 1px solid #cbd5e1; padding: 6px 12px; display: flex; align-items: center; gap: 8px;'>" & 
            "<div style='background-color: #fff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 2px 6px; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; color: #1e293b; min-width: 35px; text-align: center;'>A1</div>" & 
            "<div style='font-family: Consolas, monospace; font-style: italic; color: #107c41; font-weight: bold; font-size: 13px;'>fx</div>" & 
            "<div style='flex-grow: 1; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 2px 8px; font-family: Consolas, monospace; font-size: 11px; color: #475569; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;'>" & 
                "=CÉLULA(""conteudo""; Fato_Departamento[Departamento])" & 
            "</div>" & 
        "</div>" & 

        -- Grid de Dados
        "<div style='overflow-x: auto; width: 100%; max-height: 480px;'>" & 
            "<table style='width: 100%; border-collapse: collapse; min-width: 700px;'>" & 
                "<thead>" & 
                    "<tr style='background-color: #e2e8f0;'>" & 
                        "<th style='width: 40px; border-right: 1px solid #cbd5e1; border-bottom: 2px solid #94a3b8; background-color: #f1f5f9;'></th>" & 
                        "<th " & _LetterStyle & ">A</th>" & 
                        "<th " & _LetterStyle & ">B</th>" & 
                        "<th " & _LetterStyle & ">C</th>" & 
                        "<th " & _LetterStyle & ">D</th>" & 
                        "<th " & _LetterStyle & ">E</th>" & 
                        "<th " & _LetterStyle & ">F</th>" & 
                    "</tr>" & 
                    "<tr>" & 
                        "<th style='background-color: #f1f5f9; border-right: 1px solid #cbd5e1; border-bottom: 2px solid #cbd5e1;'></th>" & 
                        "<th " & _HeaderStyle & ">DEPARTAMENTO / SETOR</th>" & 
                        "<th " & _HeaderStyle & ">OPs VINCULADAS</th>" & 
                        "<th " & _HeaderStyle & ">PRODUÇÃO REGISTRADA</th>" & 
                        "<th " & _HeaderStyle & ">REFUGO GERAL</th>" & 
                        "<th " & _HeaderStyle & ">TOTAL GERAL</th>" & 
                        "<th " & _HeaderStyle & ">PERDA % IND.</th>" & 
                    "</tr>" & 
                "</thead>" & 
                "<tbody>" & 
                    _LinhasTabela & 
                    -- Linha Totalizadora
                    "<tr style='background-color: #1e293b; color: white; font-weight: bold; border-top: 2px solid #475569;'>" & 
                        "<td style='background-color: #475569; color: white; text-align: center; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; border-right: 1px solid #64748b; padding: 10px 4px;'>Σ</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-size: 11px; text-align: left; font-weight: 800; font-family: Segoe UI, sans-serif;'>TOTALIZADOR GERAL</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 10px; opacity: 0.7;'>Filtros ativos</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right;'>" & FORMAT(_TotalProd, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right; color: #fecdd3;'>" & FORMAT(_TotalRef, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right;'>" & FORMAT(_TotalGeral, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right; background-color: #b91c1c; color: white; font-weight: bold;'>" & FORMAT(_TotalPerda, "0.00%") & "</td>" & 
                    "</tr>" & 
                "</tbody>" & 
            "</table>" & 
        "</div>" & 

        -- Status Bar Excel
        "<div style='background-color: #107c41; color: white; font-family: Segoe UI, sans-serif; font-size: 11px; padding: 8px 16px; display: flex; align-items: center; justify-content: space-between;'>" & 
            "<strong>SITUAÇÃO: CONCLUÍDO</strong>" & 
            "<div style='display: flex; gap: 16px; font-family: Consolas, monospace; font-weight: bold;'>" & 
                "<span>SETORES: " & FORMAT(_TotalRegistros, "0") & "</span>" & 
                "<span>SOMA PROD: " & FORMAT(_TotalProd, "#,##0") & " kg</span>" & 
                "<span>SOMA REFUGO: " & FORMAT(_TotalRef, "#,##0") & " kg</span>" & 
                "<span>PERDA GERAL: " & FORMAT(_TotalPerda, "0.00%") & "</span>" & 
            "</div>" & 
        "</div>" & 
    "</div>"

RETURN _HtmlFinal
```

---

### 2. Planilha de Produção por Máquina / Ativo
**Nome da Medida Sugerida:** `Planilha_Maquina_HTML`  
**Onde criar:** Tabela `Fato_Maquina`

```dax
Planilha_Maquina_HTML = 
-- =========================================================================
-- MEDIDA DAX - PRODUÇÃO POR MÁQUINA / ATIVO (ESTILO EXCEL CORPORATIVO)
-- =========================================================================
VAR _HeaderStyle = "style='background-color: #107c41; color: white; border: 1px solid #d0d0d0; padding: 8px 12px; font-family: Segoe UI, sans-serif; font-size: 11px; text-align: center; font-weight: bold;'"
VAR _LetterStyle = "style='background-color: #f3f3f3; color: #555555; border: 1px solid #d0d0d0; padding: 4px; font-family: Consolas, monospace; font-size: 10px; text-align: center; font-weight: bold;'"
VAR _IndexStyle = "style='background-color: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; padding: 6px; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; text-align: center; font-style: italic;'"

-- Estilos padrão de células
VAR _CellMachStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Segoe UI, sans-serif; font-size: 11px; font-weight: bold; color: #1e293b; text-align: left;'"
VAR _CellNumberStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; color: #334155; text-align: right;'"

-- Cálculos Globais de Rodapé
VAR _TotalProd = SUM(Fato_Maquina[Produção (kg)])
VAR _TotalRef = SUM(Fato_Maquina[Refugo (kg)])
VAR _TotalGeral = SUM(Fato_Maquina[Total Processado (kg)])
VAR _TotalPerda = DIVIDE(_TotalRef, _TotalGeral, 0)
VAR _TotalRegistros = COUNTROWS(VALUES(Fato_Maquina[Máquina]))

-- Geração das Linhas da Planilha de Ativos
VAR _LinhasTabela = 
    CONCATENATEX(
        VALUES(Fato_Maquina[Máquina]),
        VAR _Mach = Fato_Maquina[Máquina]
        
        -- Cálculos locais para a linha deste ativo específico
        VAR _ProdVal = CALCULATE(SUM(Fato_Maquina[Produção (kg)]), Fato_Maquina[Máquina] = _Mach)
        VAR _RefVal = CALCULATE(SUM(Fato_Maquina[Refugo (kg)]), Fato_Maquina[Máquina] = _Mach)
        VAR _TotalVal = CALCULATE(SUM(Fato_Maquina[Total Processado (kg)]), Fato_Maquina[Máquina] = _Mach)
        VAR _PerdaVal = DIVIDE(_RefVal, _TotalVal, 0)
        
        -- Seqüência numérica
        VAR _SeqVal = RANKX(ALLSELECTED(Fato_Maquina[Máquina]), Fato_Maquina[Máquina], _Mach, ASC)
        
        -- Formatação Condicional baseada na Perda % (Crítica > 3% = Vermelho Suave)
        VAR _PerdaColorBg = 
            IF(_PerdaVal > 0.03, "background-color: #fee2e2; color: #991b1b; font-weight: bold;", 
            IF(_PerdaVal = 0, "background-color: #ecfdf5; color: #065f46; font-weight: bold;",
            IF(_PerdaVal < 0.015, "background-color: #f0fdf4; color: #166534;",
            "background-color: #ffffff; color: #1e293b;")))
            
        VAR _CellPerdaStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; text-align: right; " & _PerdaColorBg & "'"
        
        RETURN
            "<tr>" & 
                "<td " & _IndexStyle & ">" & FORMAT(_SeqVal, "0") & "</td>" & 
                "<td " & _CellMachStyle & ">" & _Mach & "</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_ProdVal, "#,##0") & " kg</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_RefVal, "#,##0") & " kg</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_TotalVal, "#,##0") & " kg</td>" & 
                "<td " & _CellPerdaStyle & ">" & FORMAT(_PerdaVal, "0.00%") & "</td>" & 
            "</tr>",
        ""
    )

VAR _HtmlFinal = 
    "<div style='font-family: Segoe UI, sans-serif; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.06); overflow: hidden;'>" & 
        -- Ribbon Superior
        "<div style='background-color: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between;'>" & 
            "<div style='display: flex; align-items: center; gap: 8px;'>" & 
                "<div style='background-color: #107c41; color: white; font-weight: bold; padding: 4px 8px; border-radius: 4px; font-size: 11px;'>EXCEL CONTEÚDO</div>" & 
                "<strong style='font-size: 13px; color: #334155;'>Fato_Maquina.xlsx</strong>" & 
            "</div>" & 
            "<div style='font-size: 11px; color: #107c41; font-weight: bold; display: flex; align-items: center; gap: 4px;'>" & 
                "<span style='display: inline-block; width: 8px; height: 8px; background-color: #107c41; border-radius: 50%;'></span> Sincronizado dinamicamente" & 
            "</div>" & 
        "</div>" & 
        
        -- Formula Bar
        "<div style='background-color: #f1f5f9; border-bottom: 1px solid #cbd5e1; padding: 6px 12px; display: flex; align-items: center; gap: 8px;'>" & 
            "<div style='background-color: #fff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 2px 6px; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; color: #1e293b; min-width: 35px; text-align: center;'>A1</div>" & 
            "<div style='font-family: Consolas, monospace; font-style: italic; color: #107c41; font-weight: bold; font-size: 13px;'>fx</div>" & 
            "<div style='flex-grow: 1; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 2px 8px; font-family: Consolas, monospace; font-size: 11px; color: #475569; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;'>" & 
                "=CÉLULA(""conteudo""; Fato_Maquina[Máquina])" & 
            "</div>" & 
        "</div>" & 

        -- Grid de Dados
        "<div style='overflow-x: auto; width: 100%; max-height: 480px;'>" & 
            "<table style='width: 100%; border-collapse: collapse; min-width: 700px;'>" & 
                "<thead>" & 
                    "<tr style='background-color: #e2e8f0;'>" & 
                        "<th style='width: 40px; border-right: 1px solid #cbd5e1; border-bottom: 2px solid #94a3b8; background-color: #f1f5f9;'></th>" & 
                        "<th " & _LetterStyle & ">A</th>" & 
                        "<th " & _LetterStyle & ">B</th>" & 
                        "<th " & _LetterStyle & ">C</th>" & 
                        "<th " & _LetterStyle & ">D</th>" & 
                        "<th " & _LetterStyle & ">E</th>" & 
                    "</tr>" & 
                    "<tr>" & 
                        "<th style='background-color: #f1f5f9; border-right: 1px solid #cbd5e1; border-bottom: 2px solid #cbd5e1;'></th>" & 
                        "<th " & _HeaderStyle & ">ATIVO / MÁQUINA</th>" & 
                        "<th " & _HeaderStyle & ">PRODUÇÃO REGISTRADA</th>" & 
                        "<th " & _HeaderStyle & ">REFUGO GERAL</th>" & 
                        "<th " & _HeaderStyle & ">TOTAL GERAL</th>" & 
                        "<th " & _HeaderStyle & ">DESVIO (% PERDA)</th>" & 
                    "</tr>" & 
                "</thead>" & 
                "<tbody>" & 
                    _LinhasTabela & 
                    -- Linha Totalizadora
                    "<tr style='background-color: #1e293b; color: white; font-weight: bold; border-top: 2px solid #475569;'>" & 
                        "<td style='background-color: #475569; color: white; text-align: center; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; border-right: 1px solid #64748b; padding: 10px 4px;'>Σ</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-size: 11px; text-align: left; font-weight: 800; font-family: Segoe UI, sans-serif;'>TOTALIZADOR ATIVOS</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right;'>" & FORMAT(_TotalProd, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right; color: #fecdd3;'>" & FORMAT(_TotalRef, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right;'>" & FORMAT(_TotalGeral, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right; background-color: #b91c1c; color: white; font-weight: bold;'>" & FORMAT(_TotalPerda, "0.00%") & "</td>" & 
                    "</tr>" & 
                "</tbody>" & 
            "</table>" & 
        "</div>" & 

        -- Status Bar Excel
        "<div style='background-color: #107c41; color: white; font-family: Segoe UI, sans-serif; font-size: 11px; padding: 8px 16px; display: flex; align-items: center; justify-content: space-between;'>" & 
            "<strong>SITUAÇÃO: CONCLUÍDO</strong>" & 
            "<div style='display: flex; gap: 16px; font-family: Consolas, monospace; font-weight: bold;'>" & 
                "<span>ATIVOS: " & FORMAT(_TotalRegistros, "0") & "</span>" & 
                "<span>SOMA PROD: " & FORMAT(_TotalProd, "#,##0") & " kg</span>" & 
                "<span>SOMA REFUGO: " & FORMAT(_TotalRef, "#,##0") & " kg</span>" & 
                "<span>PERDA GERAL: " & FORMAT(_TotalPerda, "0.00%") & "</span>" & 
            "</div>" & 
        "</div>" & 
    "</div>"

RETURN _HtmlFinal
```

---

### 3. TOP 10 OPs - Maior Produtividade
**Nome da Medida Sugerida:** `Planilha_Top10_Ops_Prod_HTML`  
**Onde criar:** Tabela `Fato_OP` (ou sua tabela consolidada de Ordens de Produção).  
*Nota: Ajuste as colunas `Fato_OP[OP]`, `Fato_OP[Produção]` ou correspondente se o nome físico for levemente diferente carbonado em sua base.*

```dax
Planilha_Top10_Ops_Prod_HTML = 
-- =========================================================================
-- MEDIDA DAX - TOP 10 ORDENS DE PRODUÇÃO POR PRODUTIVIDADE (EXCEL SLATE)
-- =========================================================================
VAR _HeaderStyle = "style='background-color: #0284c7; color: white; border: 1px solid #cbd5e1; padding: 8px 12px; font-family: Segoe UI, sans-serif; font-size: 11px; text-align: center; font-weight: bold;'"
VAR _LetterStyle = "style='background-color: #f8fafc; color: #64748b; border: 1px solid #cbd5e1; padding: 4px; font-family: Consolas, monospace; font-size: 10px; text-align: center; font-weight: bold;'"
VAR _IndexStyle = "style='background-color: #f1f5f9; color: #0284c7; border: 1px solid #cbd5e1; padding: 6px; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; text-align: center;'"

VAR _CellOPStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; color: #0f172a; text-align: center; background-color: #f8fafc;'"
VAR _CellDeptStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Segoe UI, sans-serif; font-size: 11px; color: #475569; text-align: left;'"
VAR _CellNumberStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; color: #0284c7; text-align: right; font-weight: bold;'"
VAR _CellNormalNumStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; color: #475569; text-align: right;'"

-- Obter as 10 OPs de Maior Volume de Produção
VAR _Top10Ops = 
    TOPN(
        10, 
        -- Garante escopo único de OPs
        VALUES(Fato_Departamento[OPs Consolidadas]), 
        CALCULATE(SUM(Fato_Departamento[Produção (kg)])), 
        DESC
    )

VAR _LinhasTabela = 
    CONCATENATEX(
        _Top10Ops,
        VAR _OpName = Fato_Departamento[OPs Consolidadas]
        VAR _ProdVal = CALCULATE(SUM(Fato_Departamento[Produção (kg)]), Fato_Departamento[OPs Consolidadas] = _OpName)
        VAR _RefVal = CALCULATE(SUM(Fato_Departamento[Refugo (kg)]), Fato_Departamento[OPs Consolidadas] = _OpName)
        VAR _PerdaVal = DIVIDE(_RefVal, _ProdVal + _RefVal, 0)
        VAR _Setor = CALCULATE(FIRSTNONBLANK(Fato_Departamento[Departamento], 1), Fato_Departamento[OPs Consolidadas] = _OpName)
        
        VAR _SeqVal = RANKX(_Top10Ops, CALCULATE(SUM(Fato_Departamento[Produção (kg)])), _ProdVal, DESC, Skip)
        
        RETURN
            "<tr>" & 
                "<td " & _IndexStyle & ">🏆 " & FORMAT(_SeqVal, "0") & "</td>" & 
                "<td " & _CellOPStyle & ">" & _OpName & "</td>" & 
                "<td " & _CellDeptStyle & ">" & _Setor & "</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_ProdVal, "#,##0") & " kg</td>" & 
                "<td " & _CellNormalNumStyle & ">" & FORMAT(_RefVal, "#,##0") & " kg</td>" & 
                "<td style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; text-align: right; background-color: #f0fdf4; color: #15803d; font-weight: bold;'>" & FORMAT(_PerdaVal, "0.00%") & "</td>" & 
            "</tr>",
        ""
    )

VAR _HtmlFinal = 
    "<div style='font-family: Segoe UI, sans-serif; background-color: #fff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); overflow: hidden;'>" & 
        -- Cabeçalho Estilo Dashboard
        "<div style='background-color: #f0f9ff; border-b: 1px solid #bae6fd; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between;'>" & 
            "<div style='display: flex; align-items: center; gap: 8px;'>" & 
                "<span style='background-color: #0284c7; color: white; padding: 3px 8px; border-radius: 4px; font-size: 9px; uppercase; font-weight: bold;'>RANKING</span>" & 
                "<strong style='font-size: 13px; color: #0369a1;'>TOP 10 Ordens de Produção (Maior Volume Líquido)</strong>" & 
            "</div>" & 
            "<span style='font-size: 10px; font-weight: bold; color: #0284c7;'>Meta > 97% de Aproveitamento</span>" & 
        ".</div>" & 
        
        -- Grid de Dados
        "<div style='overflow-x: auto; width: 100%;'>" & 
            "<table style='width: 100%; border-collapse: collapse;'>" & 
                "<thead>" & 
                    "<tr style='background-color: #f1f5f9;'>" & 
                        "<th style='width: 45px; border-right: 1px solid #cbd5e1; background-color: #e2e8f0;'></th>" & 
                        "<th " & _LetterStyle & ">OP</th>" & 
                        "<th " & _LetterStyle & ">Setor Vinculado</th>" & 
                        "<th " & _LetterStyle & ">Produção Líquida</th>" & 
                        "<th " & _LetterStyle & ">Refugo Acumulado</th>" & 
                        "<th " & _LetterStyle & ">Perda Real %</th>" & 
                    "</tr>" & 
                    "<tr>" & 
                        "<th style='background-color: #e2e8f0; border-right: 1px solid #cbd5e1; border-bottom: 2px solid #cbd5e1;'></th>" & 
                        "<th " & _HeaderStyle & ">NÚMERO DA OP</th>" & 
                        "<th " & _HeaderStyle & ">SETOR / DEPARTAMENTO</th>" & 
                        "<th " & _HeaderStyle & ">PRODUÇÃO LÍQUIDA (KG)</th>" & 
                        "<th " & _HeaderStyle & ">REFUGO REGISTRADO (KG)</th>" & 
                        "<th " & _HeaderStyle & ">ÍNDICE DE PERDA %</th>" & 
                    "</tr>" & 
                "</thead>" & 
                "<tbody>" & 
                    _LinhasTabela & 
                "</tbody>" & 
            "</table>" & 
        "</div>" & 
    "</div>"

RETURN _HtmlFinal
```

---

### 4. TOP 10 OPs - Maior Refugo (% Perda)
**Nome da Medida Sugerida:** `Planilha_Top10_Ops_Refugo_HTML`  
**Onde criar:** Tabela `Fato_OP` (ou sua tabela consolidada de Ordens de Produção).

```dax
Planilha_Top10_Ops_Refugo_HTML = 
-- =========================================================================
-- MEDIDA DAX - TOP 10 ORDENS DE PRODUÇÃO COM MAIOR REFUGO (ATENÇÃO VERMELHA)
-- =========================================================================
VAR _HeaderStyle = "style='background-color: #dc2626; color: white; border: 1px solid #cbd5e1; padding: 8px 12px; font-family: Segoe UI, sans-serif; font-size: 11px; text-align: center; font-weight: bold;'"
VAR _LetterStyle = "style='background-color: #f8fafc; color: #64748b; border: 1px solid #cbd5e1; padding: 4px; font-family: Consolas, monospace; font-size: 10px; text-align: center; font-weight: bold;'"
VAR _IndexStyle = "style='background-color: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 6px; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; text-align: center;'"

VAR _CellOPStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; color: #01e293b; text-align: center; background-color: #fdf2f2;'"
VAR _CellDeptStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Segoe UI, sans-serif; font-size: 11px; color: #475569; text-align: left;'"
VAR _CellNumberStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; color: #475569; text-align: right;'"
VAR _CellRefuseStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; color: #b91c1c; text-align: right; font-weight: bold;'"

-- Filtro TOP 10 pelo cálculo de Refugo (kg) ou maior % de desvio
VAR _Top10OpsRef = 
    TOPN(
        10, 
        VALUES(Fato_Departamento[OPs Consolidadas]), 
        CALCULATE(SUM(Fato_Departamento[Refugo (kg)])), 
        DESC
    )

VAR _LinhasTabela = 
    CONCATENATEX(
        _Top10OpsRef,
        VAR _OpName = Fato_Departamento[OPs Consolidadas]
        VAR _ProdVal = CALCULATE(SUM(Fato_Departamento[Produção (kg)]), Fato_Departamento[OPs Consolidadas] = _OpName)
        VAR _RefVal = CALCULATE(SUM(Fato_Departamento[Refugo (kg)]), Fato_Departamento[OPs Consolidadas] = _OpName)
        VAR _PerdaVal = DIVIDE(_RefVal, _ProdVal + _RefVal, 0)
        VAR _Setor = CALCULATE(FIRSTNONBLANK(Fato_Departamento[Departamento], 1), Fato_Departamento[OPs Consolidadas] = _OpName)
        
        VAR _SeqVal = RANKX(_Top10OpsRef, CALCULATE(SUM(Fato_Departamento[Refugo (kg)])), _RefVal, DESC, Skip)
        
        RETURN
            "<tr>" & 
                "<td " & _IndexStyle & ">⚠️ " & FORMAT(_SeqVal, "0") & "</td>" & 
                "<td " & _CellOPStyle & ">" & _OpName & "</td>" & 
                "<td " & _CellDeptStyle & ">" & _Setor & "</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_ProdVal, "#,##0") & " kg</td>" & 
                "<td " & _CellRefuseStyle & ">" & FORMAT(_RefVal, "#,##0") & " kg</td>" & 
                "<td style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; text-align: right; background-color: #fee2e2; color: #991b1b; font-weight: bold;'>" & FORMAT(_PerdaVal, "0.00%") & "</td>" & 
            "</tr>",
        ""
    )

VAR _HtmlFinal = 
    "<div style='font-family: Segoe UI, sans-serif; background-color: #fff; border: 1px solid #fecaca; border-radius: 12px; box-shadow: 0 4px 12px rgba(220, 38, 38, 0.04); overflow: hidden;'>" & 
        -- Cabeçalho Crítico Rojo
        "<div style='background-color: #fef2f2; border-b: 1px solid #fecaca; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between;'>" & 
            "<div style='display: flex; align-items: center; gap: 8px;'>" & 
                "<span style='background-color: #dc2626; color: white; padding: 3px 8px; border-radius: 4px; font-size: 9px; uppercase; font-weight: bold;'>CRÍTICO</span>" & 
                "<strong style='font-size: 13px; color: #991b1b;'>TOP 10 Ordens de Produção (Maior Volume de Refugo)</strong>" & 
            "</div>" & 
            "<span style='font-size: 10px; font-weight: bold; color: #991b1b;'>Foco em perdas acumuladas</span>" & 
        "</div>" & 
        
        -- Grid de Dados
        "<div style='overflow-x: auto; width: 100%;'>" & 
            "<table style='width: 100%; border-collapse: collapse;'>" & 
                "<thead>" & 
                    "<tr style='background-color: #f1f5f9;'>" & 
                        "<th style='width: 45px; border-right: 1px solid #cbd5e1; background-color: #cbd5e1;'></th>" & 
                        "<th " & _LetterStyle & ">OP</th>" & 
                        "<th " & _LetterStyle & ">Setor Relacionado</th>" & 
                        "<th " & _LetterStyle & ">Produção Líquida</th>" & 
                        "<th " & _LetterStyle & ">Refugo Acumulado</th>" & 
                        "<th " & _LetterStyle & ">% Perda Crítica</th>" & 
                    "</tr>" & 
                    "<tr>" & 
                        "<th style='background-color: #cbd5e1; border-right: 1px solid #cbd5e1; border-bottom: 2px solid #cbd5e1;'></th>" & 
                        "<th " & _HeaderStyle & ">NÚMERO DA OP</th>" & 
                        "<th " & _HeaderStyle & ">SETOR / DEPARTAMENTO</th>" & 
                        "<th " & _HeaderStyle & ">PRODUÇÃO LÍQUIDA (KG)</th>" & 
                        "<th " & _HeaderStyle & ">REFUGO REGISTRADO (KG)</th>" & 
                        "<th " & _HeaderStyle & ">ÍNDICE DE PERDA %</th>" & 
                    "</tr>" & 
                "</thead>" & 
                "<tbody>" & 
                    _LinhasTabela & 
                "</tbody>" & 
            "</table>" & 
        "</div>" & 
    "</div>"

RETURN _HtmlFinal
```

---

### 5. Painel Superior com KPIs Excel (Cards Corporativos)
Esta medida cria a barra superior de indicadores corporativos consolidando todos os desvios e somas num **único layout responsivo no estilo grades de Excel**.  
**Nome da Medida Sugerida:** `Cards_KPI_Excel_HTML`  
**Onde criar:** Qualquer tabela (`Fato_Departamento` ou `Fato_Maquina`).

```dax
Cards_KPI_Excel_HTML = 
-- =========================================================================
-- MEDIDA DAX - CARDS DE RESUMO KPI CORPORATIVO (ESTILO CELL SHEET EXCEL)
-- =========================================================================
VAR _TotalProd = SUM(Fato_Departamento[Produção (kg)])
VAR _TotalRef = SUM(Fato_Departamento[Refugo (kg)])
VAR _TotalGeral = SUM(Fato_Departamento[Total Processado (kg)])
VAR _TotalPerda = DIVIDE(_TotalRef, _TotalGeral, 0)

-- Definição de cores e alertas dinâmicos
VAR _StatusLabel = IF(_TotalPerda > 0.030, "PERDAS ELEVADAS (Ações necessárias)", "EFICIÊNCIA EM CONFORMIDADE")
VAR _StatusBg = IF(_TotalPerda > 0.030, "#fee2e2", "#ecfdf5")
VAR _StatusTextColor = IF(_TotalPerda > 0.030, "#991b1b", "#065f46")
VAR _StatusBorder = IF(_TotalPerda > 0.030, "#fca5a5", "#a7f3d0")

VAR _HtmlFinal = 
    "<div style='display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; font-family: Segoe UI, sans-serif; margin-bottom: 8px;'>" & 
        
        -- CARD 1: PRODUÇÃO LÍQUIDA
        "<div style='background-color: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 16px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 2px 4px rgba(0,0,0,0.03); border-left: 5px solid #107c41;'>" & 
            "<span style='font-size: 10.5px; font-weight: bold; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px; margin-bottom: 6px;'>Produção Líquida Retornada (kg)</span>" & 
            "<div style='display: flex; align-items: baseline; gap: 4px;'>" & 
                "<strong style='font-size: 22px; color: #0f172a; font-family: Consolas, monospace;'>" & FORMAT(_TotalProd, "#,##0") & "</strong>" & 
                "<span style='font-size: 12.5px; font-weight: bold; color: #107c41;'>kg</span>" & 
            "</div>" & 
            "<span style='font-size: 10px; color: #94a3b8; font-style: italic; margin-top: 6px;'>Fórmula: =SOMA(Fato_Depto[Prod])</span>" & 
        "</div>" & 

        -- CARD 2: REFUGO ACUMULADO
        "<div style='background-color: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 16px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 2px 4px rgba(0,0,0,0.03); border-left: 5px solid #f59e0b;'>" & 
            "<span style='font-size: 10.5px; font-weight: bold; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px; margin-bottom: 6px;'>Refugo Acumulado Descartado</span>" & 
            "<div style='display: flex; align-items: baseline; gap: 4px;'>" & 
                "<strong style='font-size: 22px; color: #b45309; font-family: Consolas, monospace;'>" & FORMAT(_TotalRef, "#,##0") & "</strong>" & 
                "<span style='font-size: 12.5px; font-weight: bold; color: #b45309;'>kg</span>" & 
            "</div>" & 
            "<span style='font-size: 10px; color: #94a3b8; font-style: italic; margin-top: 6px;'>Fórmula: =SOMA(Fato_Depto[Refugo])</span>" & 
        "</div>" & 

        -- CARD 3: TOTAL DE ENTRADA PROCESSADO
        "<div style='background-color: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 16px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 2px 4px rgba(0,0,0,0.03); border-left: 5px solid #0284c7;'>" & 
            "<span style='font-size: 10.5px; font-weight: bold; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px; margin-bottom: 6px;'>Total de Entrada Processado</span>" & 
            "<div style='display: flex; align-items: baseline; gap: 4px;'>" & 
                "<strong style='font-size: 22px; color: #0369a1; font-family: Consolas, monospace;'>" & FORMAT(_TotalGeral, "#,##0") & "</strong>" & 
                "<span style='font-size: 12.5px; font-weight: bold; color: #0284c7;'>kg</span>" & 
            "</div>" & 
            "<span style='font-size: 10px; color: #94a3b8; font-style: italic; margin-top: 6px;'>Fórmula: =SOMA(Prod + Refugo)</span>" & 
        "</div>" & 

        -- CARD 4: INDICADOR GLOBAL DE PERDA %
        "<div style='background-color: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 16px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 2px 4px rgba(0,0,0,0.03); border-left: 5px solid #ef4444;'>" & 
            "<span style='font-size: 10.5px; font-weight: bold; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px; margin-bottom: 6px;'>Índice de Perda Global (%)</span>" & 
            "<div style='display: flex; align-items: baseline; gap: 4px;'>" & 
                "<strong style='font-size: 22px; color: #b91c1c; font-family: Consolas, monospace;'>" & FORMAT(_TotalPerda, "0.00%") & "</strong>" & 
            "</div>" & 
            "<div style='margin-top: 6px; padding: 3px 8px; border-radius: 4px; border: 1px solid " & _StatusBorder & "; background-color: " & _StatusBg & "; color: " & _StatusTextColor & "; font-weight: bold; font-size: 9px; text-align: center; text-transform: uppercase; letter-spacing: 0.3px;'>" & 
                _StatusLabel & 
            "</div>" & 
        "</div>" & 

    "</div>"

RETURN _HtmlFinal
```

---

## 🛠️ Como Utilizar no seu Power BI

1. No seu Power BI Desktop, adicione o visual personalizado **HTML Content** à sua tela.
2. Crie uma **Nova Medida** na sua tabela (ex. `Fato_Departamento` ou outra pertinente).
3. Cole o código correspondente acima e ajuste o nome das tabelas ou colunas caso o modelo físico difira do modelo simulado.
4. Arraste a nova medida criada para o campo **Values** (ou **Html**) nas configurações do visual personalizado.
5. Pronto! Suas tabelas e KPIs agora possuem um estilo corporativo impecável e reagem automaticamente aos filtros de segmentadores selecionados no Power BI!
