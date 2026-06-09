# Código e Fórmulas DAX para Power BI (Aparência Excel)

Este guia contém as fórmulas **DAX** corrigidas e otimizadas para gerar visualizações completas no estilo planilha do Microsoft Excel diretamente no **Power BI** utilizando o suplemento visual personalizado **HTML Content** (da Microsoft AppSource).

---

## 🔎 Análise do Erro que ocorria no seu DAX

Olhando os prints enviados, identificamos três erros sintáticos que impediam a compilação do DAX pelo Power BI:

1. **Uso de Palavra Reservada (`Rows`)**: 
   Em DAX, `Row` ou `Rows` são palavras-chave reservadas internamente (usadas em funções nativas como `ROW()`). Usá-la como o nome de uma variável (`VAR Rows = ...`) quebrava o interpretador, reportando o erro: `Rows é uma palavra reservada`.
   * **Correção**: Alterado o nome da variável para `_LinhasTabela` ou `_HtmlRows`.

2. **Aspas Simples em Literais de Texto**: 
   No DAX, expressões literais de strings devem ser sempre encapsuladas por aspas duplas `"`. No código do print, havia o uso de aspas simples isoladas (ex: `' - '` ou trechos de aspas simples antes de concatenações). O Power BI tenta interpretar qualquer aspa simples como referência a nomes de **tabelas** (ex: `'Fato_Departamento'`), gerando o erro de sintaxe.
   * **Correção**: Todos os delimitadores de strings de HTML e caracteres extras foram configurados exclusivamente com aspas duplas de DAX `"`, e quaisquer aspas duplas internas do HTML foram duplicadas para escape `""` ou convertidas com segurança em aspas simples internas.

3. **Falta de Clausula `RETURN` no escopo interno do `CONCATENATEX`**:
   Ao criar variáveis internas em iteradores como o `CONCATENATEX`, é necessário retornar um escopo explícito de expressão usando o `RETURN` adjacente.

---

## 📋 1. Código DAX Corrigido: Planilha de Departamentos (`Planilha_Depto_HTML`)

Esta medida concatena os dados de todos os setores e gera a tabela dinâmica estilo Microsoft Excel. Crie uma **Nova Medida** na tabela `Fato_Departamento` e cole o código abaixo:

```dax
Planilha_Depto_HTML = 
--========================================================================
-- MEDIDA DAX - PLANILHA EXCEL DE DEPARTAMENTOS PARA POWER BI
--========================================================================
VAR _HeaderStyle = "style='background-color: #107c41; color: white; border: 1px solid #d0d0d0; padding: 8px 12px; font-family: Segoe UI, sans-serif; font-size: 11px; text-align: center; font-weight: bold;'"
VAR _LetterStyle = "style='background-color: #f3f3f3; color: #555555; border: 1px solid #d0d0d0; padding: 4px; font-family: Consolas, monospace; font-size: 10px; text-align: center; font-weight: bold;'"
VAR _IndexStyle = "style='background-color: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; padding: 6px; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; text-align: center; font-style: italic;'"

-- Estilos padrão de células
VAR _CellDeptStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Segoe UI, sans-serif; font-size: 11px; font-weight: bold; color: #1e293b; text-align: left;'"
VAR _CellOpsStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 10px; color: #475569; text-align: left; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;'"
VAR _CellNumberStyle = "style='padding: 6px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 11px; color: #334155; text-align: right;'"

-- Cálculos Globais de Rodapé (Totalizadores do Fechamento)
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
        
        -- OPs Consolidadas (concatenando as OPs únicas vinculadas a este setor)
        VAR _Ops = CALCULATE(SELECTEDVALUE(Fato_Departamento[OPs Consolidadas], CONCATENATEX(VALUES(Fato_Departamento[OPs Consolidadas]), Fato_Departamento[OPs Consolidadas], ", ")), Fato_Departamento[Departamento] = _Dept)
        
        -- Gerando sequência numérica simulando linhas do Excel através da ordem alfabética
        VAR _SeqVal = RANKX(ALLSELECTED(Fato_Departamento[Departamento]), Fato_Departamento[Departamento], _Dept, ASC)
        
        -- Formatação Condicional baseada na Perda % (Crítica > 3% = Vermelho Suave | Eficiência Máxima 0% = Verde)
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

-- Montagem Final do HTML simulando o painel de planilha do Excel
VAR _HtmlFinal = 
    "<div style='font-family: Segoe UI, sans-serif; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); overflow: hidden;'>" & 
        
        -- 1. Faixa Superior (Excel Ribbon Visual)
        "<div style='background-color: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 12px 16px; display: flex; align-items: center; justify-between; justify-content: space-between;'>" & 
            "<div style='display: flex; align-items: center; gap: 8px;'>" & 
                "<div style='background-color: #107c41; color: white; font-weight: bold; padding: 4.5px 10px; border-radius: 4px; font-size: 11px; letter-spacing: 0.5px; font-family: Segoe UI, sans-serif;'>FERROSIDER PLANILHAS</div>" & 
                "<strong style='font-size: 13px; color: #334155; font-family: Segoe UI, sans-serif;'>Fato_Departamento.xlsx</strong>" & 
            "</div>" & 
            "<div style='font-size: 11px; color: #107c41; font-weight: bold; display: flex; align-items: center; gap: 4px; font-family: Segoe UI, sans-serif;'>" & 
                "<span style='display: inline-block; width: 8px; height: 8px; background-color: #107c41; border-radius: 50%;'></span> Sincronizado com Filtros do BI" & 
            "</div>" & 
        "</div>" & 
        
        -- 2. Barra de Formulários Ativa (fx)
        "<div style='background-color: #f1f5f9; border-bottom: 1px solid #cbd5e1; padding: 6px 12px; display: flex; align-items: center; gap: 8px;'>" & 
            "<div style='background-color: #fff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 3px 8px; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; color: #1e293b; min-width: 40px; text-align: center;'>A1</div>" & 
            "<div style='height: 16px; width: 1px; background-color: #cbd5e1;'></div>" & 
            "<div style='font-family: Consolas, monospace; font-style: italic; color: #107c41; font-weight: bold; font-size: 13px;'>fx</div>" & 
            "<div style='flex-grow: 1; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 3px 10px; font-family: Consolas, monospace; font-size: 11px; color: #475569; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;'>" & 
                "=CÉLULA(""conteudo""; Fato_Departamento[Departamento])" & 
            "</div>" & 
        "</div>" & 

        -- 3. Grid Principal com os Alfas de Célula (Letras de coluna A, B, C...)
        "<div style='overflow-x: auto; width: 100%; max-height: 480px;'>" & 
            "<table style='width: 100%; border-collapse: collapse; min-width: 800px;'>" & 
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
                        "<th " & _HeaderStyle & ">PRODUÇÃO LÍQUIDA</th>" & 
                        "<th " & _HeaderStyle & ">REFUGO ACUMULADO</th>" & 
                        "<th " & _HeaderStyle & ">TOTAL PROCESSADO</th>" & 
                        "<th " & _HeaderStyle & ">PERDA % IND.</th>" & 
                    "</tr>" & 
                "</thead>" & 
                "<tbody>" & 
                    _LinhasTabela & 
                    -- Linha de Fechamento do Rodapé com Estilo Linha de Célula e Caractere Sigma
                    "<tr style='background-color: #1e293b; color: white; font-weight: bold; border-top: 2px solid #475569;'>" & 
                        "<td style='background-color: #475569; color: white; text-align: center; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; border-right: 1px solid #64748b; padding: 10px 4px;'>Σ</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-size: 11px; text-align: left; font-weight: 800; font-family: Segoe UI, sans-serif;'>TOTALIZADOR DOS SETORES</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 10px; text-align: left; opacity: 0.7;'>Geral Consolidado</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right;'>" & FORMAT(_TotalProd, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right; color: #fecdd3;'>" & FORMAT(_TotalRef, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right;'>" & FORMAT(_TotalGeral, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right; background-color: #be123c; color: white; font-weight: bold;'>" & FORMAT(_TotalPerda, "0.00%") & "</td>" & 
                    "</tr>" & 
                "</tbody>" & 
            "</table>" & 
        "</div>" & 

        -- 4. Barra de Status Rodapé Verde do Excel
        "<div style='background-color: #107c41; color: white; font-family: Segoe UI, sans-serif; font-size: 10.5px; padding: 8px 16px; display: flex; align-items: center; justify-between; justify-content: space-between;'>" & 
            "<strong style='letter-spacing: 0.5px;'>PRONTO</strong>" & 
            "<div style='display: flex; gap: 16px; font-family: Consolas, monospace; font-weight: bold;'>" & 
                "<span>CONTAGEM SETORES: " & FORMAT(_TotalRegistros, "0") & "</span>" & 
                "<span>SOMA PROD.: " & FORMAT(_TotalProd, "#,##0") & " kg</span>" & 
                "<span>SOMA REFUGO: " & FORMAT(_TotalRef, "#,##0") & " kg</span>" & 
                "<span>MÉDIA PERDA GERAL: " & FORMAT(_TotalPerda, "0.00%") & "</span>" & 
            "</div>" & 
        "</div>" & 
    "</div>"

RETURN _HtmlFinal
```

---

## ⚙️ 2. Código DAX Corrigido: Planilha de Ativos / Máquinas (`Planilha_Maquina_HTML`)

Esta medida calcula os dados específicos para a planilha de ativos/máquinas (`Fato_Maquina`). Crie uma **Nova Medida** na tabela `Fato_Maquina`:

```dax
Planilha_Maquina_HTML = 
--========================================================================
-- MEDIDA DAX - PLANILHA EXCEL DE MÁQUINAS PARA POWER BI
--========================================================================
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

-- Geração das Linhas da Planilha de Máquinas
VAR _LinhasTabela = 
    CONCATENATEX(
        VALUES(Fato_Maquina[Máquina]),
        VAR _MachName = Fato_Maquina[Máquina]
        
        -- Cálculos locais para a linha deste ativo específico
        VAR _ProdVal = CALCULATE(SUM(Fato_Maquina[Produção (kg)]), Fato_Maquina[Máquina] = _MachName)
        VAR _RefVal = CALCULATE(SUM(Fato_Maquina[Refugo (kg)]), Fato_Maquina[Máquina] = _MachName)
        VAR _TotalVal = CALCULATE(SUM(Fato_Maquina[Total Processado (kg)]), Fato_Maquina[Máquina] = _MachName)
        VAR _PerdaVal = DIVIDE(_RefVal, _TotalVal, 0)
        
        -- Sequencial numérico do Excel ordenado por produção
        VAR _SeqVal = RANKX(ALLSELECTED(Fato_Maquina[Máquina]), Fato_Maquina[Máquina], _MachName, ASC)
        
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
                "<td " & _CellMachStyle & ">" & _MachName & "</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_ProdVal, "#,##0") & " kg</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_RefVal, "#,##0") & " kg</td>" & 
                "<td " & _CellNumberStyle & ">" & FORMAT(_TotalVal, "#,##0") & " kg</td>" & 
                "<td " & _CellPerdaStyle & ">" & FORMAT(_PerdaVal, "0.00%") & "</td>" & 
            "</tr>",
        ""
    )

-- Montagem Final do HTML simulando o painel de planilha do Excel
VAR _HtmlFinal = 
    "<div style='font-family: Segoe UI, sans-serif; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); overflow: hidden;'>" & 
        
        -- 1. Faixa Superior (Excel Ribbon Visual)
        "<div style='background-color: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between;'>" & 
            "<div style='display: flex; align-items: center; gap: 8px;'>" & 
                "<div style='background-color: #107c41; color: white; font-weight: bold; padding: 4.5px 10px; border-radius: 4px; font-size: 10px; letter-spacing: 0.5px; font-family: Segoe UI, sans-serif;'>FERROSIDER PLANILHAS</div>" & 
                "<strong style='font-size: 13px; color: #334155;'>Fato_Maquina.xlsx</strong>" & 
            "</div>" & 
            "<div style='font-size: 11px; color: #107c41; font-weight: bold; display: flex; align-items: center; gap: 4px;'>" & 
                "<span style='display: inline-block; width: 8px; height: 8px; background-color: #107c41; border-radius: 50%;'></span> Sincronizado com Filtros do BI" & 
            "</div>" & 
        "</div>" & 
        
        -- 2. Barra de Formulários Ativa (fx)
        "<div style='background-color: #f1f5f9; border-bottom: 1px solid #cbd5e1; padding: 6px 12px; display: flex; align-items: center; gap: 8px;'>" & 
            "<div style='background-color: #fff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 3px 8px; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; color: #1e293b; min-width: 40px; text-align: center;'>A1</div>" & 
            "<div style='height: 16px; width: 1px; background-color: #cbd5e1;'></div>" & 
            "<div style='font-family: Consolas, monospace; font-style: italic; color: #107c41; font-weight: bold; font-size: 13px;'>fx</div>" & 
            "<div style='flex-grow: 1; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 3px 10px; font-family: Consolas, monospace; font-size: 11px; color: #475569; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;'>" & 
                "=CÉLULA(""conteudo""; Fato_Maquina[Máquina])" & 
            "</div>" & 
        "</div>" & 

        -- 3. Grid Principal com os Alfas de Célula (Letras de coluna A, B, C...)
        "<div style='overflow-x: auto; width: 100%; max-height: 480px;'>" & 
            "<table style='width: 100%; border-collapse: collapse; min-width: 800px;'>" & 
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
                        "<th " & _HeaderStyle & ">TOTAL PROCESSADO</th>" & 
                        "<th " & _HeaderStyle & ">DESVIO (% PERDA)</th>" & 
                    "</tr>" & 
                "</thead>" & 
                "<tbody>" & 
                    _LinhasTabela & 
                    -- Linha de Fechamento do Rodapé com Estilo Linha de Célula e Caractere Sigma
                    "<tr style='background-color: #1e293b; color: white; font-weight: bold; border-top: 2px solid #475569;'>" & 
                        "<td style='background-color: #475569; color: white; text-align: center; font-family: Consolas, monospace; font-size: 11px; font-weight: bold; border-right: 1px solid #64748b; padding: 10px 4px;'>Σ</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-size: 11px; text-align: left; font-weight: 800; font-family: Segoe UI, sans-serif;'>TOTALIZADOR GERAL</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right;'>" & FORMAT(_TotalProd, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right; color: #fecdd3;'>" & FORMAT(_TotalRef, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right;'>" & FORMAT(_TotalGeral, "#,##0") & " kg</td>" & 
                        "<td style='padding: 10px 12px; border: 1px solid #475569; font-family: Consolas, monospace; font-size: 11px; text-align: right; background-color: #be123c; color: white; font-weight: bold;'>" & FORMAT(_TotalPerda, "0.00%") & "</td>" & 
                    "</tr>" & 
                "</tbody>" & 
            "</table>" & 
        "</div>" & 

        -- 4. Rodapé Verde Estilo Excel Barra de Status
        "<div style='background-color: #107c41; color: white; font-family: Segoe UI, sans-serif; font-size: 10.5px; padding: 8px 16px; display: flex; align-items: center; justify-content: space-between;'>" & 
            "<strong>PRONTO</strong>" & 
            "<div style='display: flex; gap: 16px; font-family: Consolas, monospace; font-weight: bold;'>" & 
                "<span>ATIVOS MAQUINÁRIO: " & FORMAT(_TotalRegistros, "0") & "</span>" & 
                "<span>SOMA PROD: " & FORMAT(_TotalProd, "#,##0") & " kg</span>" & 
                "<span>SOMA REFUGO: " & FORMAT(_TotalRef, "#,##0") & " kg</span>" & 
                "<span>MÉDIA PERDA GERAL: " & FORMAT(_TotalPerda, "0.00%") & "</span>" & 
            "</div>" & 
        "</div>" & 
    "</div>"

RETURN _HtmlFinal
```

---

## 🚀 Como Aplicar e Visualizar no seu Power BI (Passo a Passo)

Para renderizar esses códigos de planilha interativos e dinâmicos no seu Power BI Desktop, siga estas etapas rápidas:

1. **Adicionar o Visual Personalizado de HTML**:
   * No painel lateral **Visualizações (Visualizations)**, clique no ícone de três pontos `...` (Obter mais visuais / Get more visuals).
   * Busque por **HTML Content** (certificado pela OKViz ou KTeam) e clique em **Adicionar**.

2. **Criar a Nova Medida DAX**:
   * Clique com o botão direito na sua tabela `Fato_Departamento` ou `Fato_Maquina`.
   * Selecione **Nova Medida (New Measure)**.
   * Cole um dos códigos DAX acima correspondentes.

3. **Configurar o Visual**:
   * Clique no ícone do visual **HTML Content** que você adicionou nas suas visualizações para inseri-lo na tela.
   * Arraste a medida criada (ex: `Planilha_Depto_HTML`) para o campo de dados **Values** (ou **Html**) do visual.
   * O Power BI gerará e estilizará instantaneamente a planilha corporativa interativa do Excel com os dados reais e filtragem dinâmica calculados em tempo de execução!
