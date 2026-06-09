# Guia de Implementação com Deneb no Power BI (Vega-Lite)

O **Deneb** é o visual personalizado ideal para o Power BI quando buscamos fidelidade máxima de design e dinamismo perfeito (responsividade aos slicers e cross-filtering nativos). Ele utiliza a linguagem declarativa **Vega-Lite**, permitindo que você construa tabelas, grades e layouts no estilo Excel corporativo com precisão milimétrica.

Abaixo, você encontrará o código JSON em Vega-Lite e os passos de configuração para cada uma das cinco visões solicitadas.

---

## 🚀 Como Configurar qualquer Visual do Deneb no Power BI

1. Adicione o visual **Deneb (Declarative Visualization in Power BI)** no seu relatório (disponível no AppSource).
2. Arraste as colunas/medidas de dados do Power BI para o balde (bucket) **Dataset** (campos especificados abaixo para cada tabela).
3. Clique nas reticências `...` no canto superior direito do visual e selecione **Editar (Edit)**.
4. Escolha **Nova Especificação (New Spec)**, selecione **Vega-Lite** e use o modelo vazio (Empty).
5. Cole o código JSON fornecido abaixo e clique no botão **Aplicar (Apply - ícone de Play)**.

---

## 📊 1. Produção por Departamento (Estilo Excel Corporativo)

### 📌 Campos a arrastar para o Dataset do Deneb:
*   `Departamento` (Coluna)
*   `Produção (kg)` (Medida de soma de volume limpo)
*   `Refugo (kg)` (Medida de soma de refugo)
*   `Total Processado (kg)` (Medida de volume total de entrada)
*   `Perda %` (Medida de porcentagem de perda)

### 💻 Código JSON (Especificação Deneb):
```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "description": "Planilha Excel de Departamentos utilizando Deneb e Vega-Lite",
  "data": {"name": "dataset"},
  "spacing": 0,
  "vconcat": [
    {
      "description": "Faixa Superior Excel (Formula Bar)",
      "height": 30,
      "width": "container",
      "layer": [
        {
          "mark": {"type": "rect", "color": "#f1f5f9", "stroke": "#cbd5e1", "strokeWidth": 1},
          "encoding": {
            "x": {"value": 0},
            "y": {"value": 0},
            "x2": {"value": 600},
            "y2": {"value": 30}
          }
        },
        {
          "mark": {
            "type": "text",
            "align": "left",
            "baseline": "middle",
            "dx": 15,
            "dy": 15,
            "font": "Consolas, monospace",
            "fontSize": 12,
            "fontWeight": "bold",
            "color": "#107c41",
            "text": "fx"
          }
        },
        {
          "mark": {
            "type": "text",
            "align": "left",
            "baseline": "middle",
            "dx": 40,
            "dy": 15,
            "font": "Consolas, monospace",
            "fontSize": 11,
            "color": "#475569",
            "text": "=FATO_DEPARTAMENTO[Soma de Produção Líquida por Setor]"
          }
        }
      ]
    },
    {
      "description": "Tabela de Informação por Setor",
      "hconcat": [
        {
          "width": 180,
          "title": {
            "text": "A | DEPARTAMENTO",
            "anchor": "start"
          },
          "mark": {
            "type": "text", 
            "align": "left", 
            "baseline": "middle",
            "font": "Segoe UI, sans-serif",
            "fontWeight": "bold",
            "fontSize": 11,
            "color": "#1e293b",
            "dx": 10
          },
          "encoding": {
            "y": {
              "field": "Departamento", 
              "type": "nominal", 
              "axis": {
                "title": null, 
                "labels": false,
                "grid": true, 
                "gridColor": "#cbd5e1",
                "labelPadding": 10,
                "labelFont": "Segoe UI",
                "labelFontSize": 11,
                "domain": false,
                "ticks": false
              }
            },
            "text": {"field": "Departamento", "type": "nominal"}
          }
        },
        {
          "width": 110,
          "title": {
            "text": "B | PRODUÇÃO (kg)",
            "anchor": "end"
          },
          "mark": {
            "type": "text", 
            "align": "right", 
            "baseline": "middle",
            "font": "Consolas, monospace",
            "fontSize": 11,
            "color": "#334155",
            "dx": -8
          },
          "encoding": {
            "y": {
              "field": "Departamento", 
              "type": "nominal", 
              "axis": null
            },
            "text": {
              "field": "Produção (kg)", 
              "type": "quantitative",
              "format": ",.0f"
            }
          }
        },
        {
          "width": 100,
          "title": {
            "text": "C | REFUGO (kg)",
            "anchor": "end"
          },
          "mark": {
            "type": "text", 
            "align": "right", 
            "baseline": "middle",
            "font": "Consolas, monospace",
            "fontSize": 11,
            "color": "#b91cb9",
            "dx": -8
          },
          "encoding": {
            "y": {
              "field": "Departamento", 
              "type": "nominal", 
              "axis": null
            },
            "text": {
              "field": "Refugo (kg)", 
              "type": "quantitative",
              "format": ",.0f"
            }
          }
        },
        {
          "width": 110,
          "title": {
            "text": "D | TOTAL PROC. (kg)",
            "anchor": "end"
          },
          "mark": {
            "type": "text", 
            "align": "right", 
            "baseline": "middle",
            "font": "Consolas, monospace",
            "fontSize": 11,
            "color": "#475569",
            "dx": -8
          },
          "encoding": {
            "y": {
              "field": "Departamento", 
              "type": "nominal", 
              "axis": null
            },
            "text": {
              "field": "Total Processado (kg)", 
              "type": "quantitative",
              "format": ",.0f"
            }
          }
        },
        {
          "width": 90,
          "title": {
            "text": "E | PERDA %",
            "anchor": "middle"
          },
          "layer": [
            {
              "mark": {
                "type": "rect", 
                "height": 20, 
                "cornerRadius": 4
              },
              "encoding": {
                "x": {"value": 5},
                "x2": {"value": 85},
                "color": {
                  "field": "Perda %",
                  "type": "quantitative",
                  "scale": {
                    "domain": [0, 0.015, 0.03, 0.04],
                    "range": ["#ecfdf5", "#f0fdf4", "#fffbeb", "#fee2e2"]
                  },
                  "legend": null
                }
              }
            },
            {
              "mark": {
                "type": "text",
                "align": "center",
                "baseline": "middle",
                "font": "Consolas, monospace",
                "fontSize": 11,
                "fontWeight": "bold"
              },
              "encoding": {
                "text": {
                  "field": "Perda %",
                  "type": "quantitative",
                  "format": ".2%"
                },
                "color": {
                  "field": "Perda %",
                  "type": "quantitative",
                  "scale": {
                    "domain": [0, 0.03],
                    "range": ["#065f46", "#b91c1c"]
                  },
                  "legend": null
                }
              }
            }
          ],
          "encoding": {
            "y": {
              "field": "Departamento", 
              "type": "nominal", 
              "axis": null
            }
          }
        }
      ]
    }
  ],
  "config": {
    "background": "#ffffff",
    "view": {"stroke": "transparent"},
    "concat": {"spacing": 8},
    "title": {
      "font": "Segoe UI",
      "fontSize": 11,
      "fontWeight": "bold",
      "color": "white",
      "background": "#107c41",
      "frame": "group"
    }
  }
}
```

---

## ⚙️ 2. Produção por Máquina / Ativo (Com Alertas Excel)

Esta visão renderiza a lista completa de máquinas agregando produção linear com preenchimento condicional de conformidade de perdas.

### 📌 Campos a arrastar para o Dataset do Deneb:
*   `Máquina` (Coluna)
*   `Produção (kg)` (Medida)
*   `Refugo (kg)` (Medida)
*   `Total Processado (kg)` (Medida)
*   `Perda %` (Medida)

### 💻 Código JSON (Especificação Deneb):
```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "description": "Tabela de Produção de Máquinas estilo Planilha com preenchimento condicional",
  "data": {"name": "dataset"},
  "spacing": 0,
  "vconcat": [
    {
      "description": "Barra de Fórmulas",
      "height": 28,
      "width": "container",
      "layer": [
        {
          "mark": {"type": "rect", "color": "#f8fafc", "stroke": "#cbd5e1", "strokeWidth": 1},
          "encoding": {
            "x": {"value": 0},
            "y": {"value": 0},
            "x2": {"value": 600},
            "y2": {"value": 28}
          }
        },
        {
          "mark": {
            "type": "text",
            "align": "left",
            "baseline": "middle",
            "dx": 12,
            "dy": 14,
            "font": "Consolas",
            "fontSize": 11,
            "fontWeight": "bold",
            "color": "#107c41",
            "text": "fx"
          }
        },
        {
          "mark": {
            "type": "text",
            "align": "left",
            "baseline": "middle",
            "dx": 32,
            "dy": 14,
            "font": "Segoe UI",
            "fontSize": 11,
            "color": "#475569",
            "text": "=PROCV(FATO_MAQUINAS[Maquina]; TabelaAtivos; 2; FALSO)"
          }
        }
      ]
    },
    {
      "hconcat": [
        {
          "width": 140,
          "title": {
            "text": "A | MÁQUINA ATIVO",
            "anchor": "start"
          },
          "mark": {
            "type": "text",
            "align": "left",
            "baseline": "middle",
            "font": "Segoe UI, sans-serif",
            "fontWeight": "bold",
            "fontSize": 11,
            "color": "#334155",
            "dx": 8
          },
          "encoding": {
            "y": {
              "field": "Máquina",
              "type": "nominal",
              "axis": {
                "title": null,
                "labels": false,
                "grid": true,
                "gridColor": "#f1f5f9",
                "labelPadding": 8,
                "domain": false,
                "ticks": false
              }
            },
            "text": {"field": "Máquina"}
          }
        },
        {
          "width": 100,
          "title": {
            "text": "B | PRODUÇÃO (kg)",
            "anchor": "end"
          },
          "mark": {
            "type": "text",
            "align": "right",
            "baseline": "middle",
            "font": "Consolas, monospace",
            "fontSize": 11,
            "color": "#1e293b",
            "dx": -8
          },
          "encoding": {
            "y": {"field": "Máquina", "type": "nominal", "axis": null},
            "text": {"field": "Produção (kg)", "type": "quantitative", "format": ",.0f"}
          }
        },
        {
          "width": 90,
          "title": {
            "text": "C | REFUGO (kg)",
            "anchor": "end"
          },
          "mark": {
            "type": "text",
            "align": "right",
            "baseline": "middle",
            "font": "Consolas, monospace",
            "fontSize": 11,
            "color": "#64748b",
            "dx": -8
          },
          "encoding": {
            "y": {"field": "Máquina", "type": "nominal", "axis": null},
            "text": {"field": "Refugo (kg)", "type": "quantitative", "format": ",.0f"}
          }
        },
        {
          "width": 80,
          "title": {
            "text": "D | % PERDA",
            "anchor": "middle"
          },
          "layer": [
            {
              "mark": {"type": "rect", "height": 18, "cornerRadius": 3},
              "encoding": {
                "x": {"value": 5},
                "x2": {"value": 75},
                "color": {
                  "field": "Perda %",
                  "type": "quantitative",
                  "scale": {
                    "domain": [0, 0.03, 0.0301],
                    "range": ["#f0fdf4", "#fffbeb", "#fee2e2"]
                  },
                  "legend": null
                }
              }
            },
            {
              "mark": {
                "type": "text",
                "align": "center",
                "baseline": "middle",
                "font": "Consolas, monospace",
                "fontSize": 11,
                "fontWeight": "bold"
              },
              "encoding": {
                "text": {"field": "Perda %", "type": "quantitative", "format": ".2%"},
                "color": {
                  "field": "Perda %",
                  "type": "quantitative",
                  "scale": {
                    "domain": [0, 0.03],
                    "range": ["#166534", "#991b1b"]
                  },
                  "legend": null
                }
              }
            }
          ],
          "encoding": {
            "y": {"field": "Máquina", "type": "nominal", "axis": null}
          }
        }
      ]
    }
  ],
  "config": {
    "background": "#ffffff",
    "view": {"stroke": "transparent"},
    "concat": {"spacing": 4},
    "title": {
      "font": "Segoe UI",
      "fontSize": 11,
      "fontWeight": "bold",
      "color": "white",
      "background": "#107c41",
      "frame": "group"
    }
  }
}
```

---

## 🏆 3. TOP 10 OPs - Maior Produtividade (Com Micro-Gráfico Acoplado)

Este design exibe o Top 10 OPs e adiciona de forma extremamente fiel uma **barra horizontal de progresso azul** dentro de cada registro, permitindo que os olhos do gestor pesem imediatamente o volume bruto de cada ordem física de produção.

### 📌 Campos a arrastar para o Dataset do Deneb:
*   `OP` (Coluna com código da Ordem)
*   `Produção (kg)` (Medida)
*   `Setor` (Coluna / Medida)

### 💻 Código JSON (Especificação Deneb):
```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "description": "Top 10 Ordens com maior produtividade utilizando barra de progresso acoplada",
  "data": {"name": "dataset"},
  "transform": [
    {"window": [{"op": "rank", "as": "Rank"}], "sort": [{"field": "Produção (kg)", "order": "desc"}]},
    {"filter": "datum.Rank <= 10"}
  ],
  "hconcat": [
    {
      "width": 160,
      "title": {
        "text": "🏆 POSTO / ORDEM",
        "anchor": "start"
      },
      "mark": {
        "type": "text",
        "align": "left",
        "baseline": "middle",
        "font": "Segoe UI, sans-serif",
        "fontWeight": "bold",
        "fontSize": 11,
        "color": "#1e293b",
        "dx": 8
      },
      "encoding": {
        "y": {
          "field": "OP",
          "type": "nominal",
          "axis": {
            "title": null,
            "grid": true,
            "gridColor": "#f1f5f9",
            "domain": false,
            "ticks": false
          },
          "sort": {"field": "Produção (kg)", "order": "desc"}
        },
        "text": {
          "expression": "'#' + datum.Rank + ' - ' + datum['OP']"
        }
      }
    },
    {
      "width": 120,
      "title": {
        "text": "SETOR RELACIONADO",
        "anchor": "start"
      },
      "mark": {
        "type": "text",
        "align": "left",
        "baseline": "middle",
        "font": "Segoe UI",
        "fontSize": 11,
        "color": "#64748b",
        "dx": 5
      },
      "encoding": {
        "y": {"field": "OP", "type": "nominal", "axis": null, "sort": {"field": "Produção (kg)", "order": "desc"}},
        "text": {"field": "Setor"}
      }
    },
    {
      "width": 180,
      "title": {
        "text": "VOLUME LÍQUIDO (kg)",
        "anchor": "start"
      },
      "layer": [
        {
          "mark": {
            "type": "bar",
            "height": 16,
            "color": "#bae6fd",
            "cornerRadiusEnd": 3
          },
          "encoding": {
            "x": {
              "field": "Produção (kg)",
              "type": "quantitative",
              "axis": null
            }
          }
        },
        {
          "mark": {
            "type": "text",
            "align": "right",
            "baseline": "middle",
            "font": "Consolas, monospace",
            "fontSize": 11,
            "fontWeight": "bold",
            "color": "#0369a1",
            "dx": -8
          },
          "encoding": {
            "x": {
              "field": "Produção (kg)",
              "type": "quantitative"
            },
            "text": {
              "field": "Produção (kg)",
              "type": "quantitative",
              "format": ",.0f"
            }
          }
        }
      ],
      "encoding": {
        "y": {"field": "OP", "type": "nominal", "axis": null, "sort": {"field": "Produção (kg)", "order": "desc"}}
      }
    }
  ],
  "config": {
    "background": "#ffffff",
    "view": {"stroke": "transparent"},
    "concat": {"spacing": 4},
    "title": {
      "font": "Segoe UI",
      "fontSize": 11,
      "fontWeight": "bold",
      "color": "white",
      "background": "#0284c7",
      "frame": "group"
    }
  }
}
```

---

## 🚨 4. TOP 10 OPs - Maior Refugo (% Perda Crítica)

Mostra o Ranking Crítico de forma clara, utilizando barras vermelhas de alerta no preenchimento do indicador de resíduos para monitoramento focalizado.

### 📌 Campos a arrastar para o Dataset do Deneb:
*   `OP` (Coluna com código da Ordem)
*   `Refugo (kg)` (Medida)
*   `Setor` (Coluna)
*   `Perda %` (Medida)

### 💻 Código JSON (Especificação Deneb):
```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "description": "Top 10 Ordens com maior acumulado de perdas e volume de descarte",
  "data": {"name": "dataset"},
  "transform": [
    {"window": [{"op": "rank", "as": "Rank"}], "sort": [{"field": "Refugo (kg)", "order": "desc"}]},
    {"filter": "datum.Rank <= 10"}
  ],
  "hconcat": [
    {
      "width": 150,
      "title": {
        "text": "📌 POSTO / ORDEM CRÍTICA",
        "anchor": "start"
      },
      "mark": {
        "type": "text",
        "align": "left",
        "baseline": "middle",
        "font": "Segoe UI",
        "fontWeight": "bold",
        "fontSize": 11,
        "color": "#991b1b",
        "dx": 8
      },
      "encoding": {
        "y": {
          "field": "OP",
          "type": "nominal",
          "axis": {
            "title": null,
            "grid": true,
            "gridColor": "#fecaca",
            "domain": false,
            "ticks": false
          },
          "sort": {"field": "Refugo (kg)", "order": "desc"}
        },
        "text": {
          "expression": "'⚠️ #' + datum.Rank + ' - ' + datum['OP']"
        }
      }
    },
    {
      "width": 140,
      "title": {
        "text": "REFUGO LÍQUIDO (kg)",
        "anchor": "start"
      },
      "layer": [
        {
          "mark": {
            "type": "bar",
            "height": 16,
            "color": "#fee2e2",
            "cornerRadiusEnd": 3
          },
          "encoding": {
            "x": {
              "field": "Refugo (kg)",
              "type": "quantitative",
              "axis": null
            }
          }
        },
        {
          "mark": {
            "type": "text",
            "align": "right",
            "baseline": "middle",
            "font": "Consolas, monospace",
            "fontSize": 11,
            "fontWeight": "bold",
            "color": "#b91c1c",
            "dx": -8
          },
          "encoding": {
            "x": {
              "field": "Refugo (kg)",
              "type": "quantitative"
            },
            "text": {
              "field": "Refugo (kg)",
              "type": "quantitative",
              "format": ",.0f"
            }
          }
        }
      ],
      "encoding": {
        "y": {"field": "OP", "type": "nominal", "axis": null, "sort": {"field": "Refugo (kg)", "order": "desc"}}
      }
    },
    {
      "width": 100,
      "title": {
        "text": "INDÍCE PERDA",
        "anchor": "middle"
      },
      "layer": [
        {
          "mark": {"type": "rect", "height": 18, "cornerRadius": 4, "color": "#fee2e2"},
          "encoding": {
            "x": {"value": 10},
            "x2": {"value": 90}
          }
        },
        {
          "mark": {
            "type": "text",
            "align": "center",
            "baseline": "middle",
            "font": "Consolas, monospace",
            "fontSize": 11,
            "fontWeight": "bold",
            "color": "#991b1b"
          },
          "encoding": {
            "text": {"field": "Perda %", "type": "quantitative", "format": ".2%"}
          }
        }
      ],
      "encoding": {
        "y": {"field": "OP", "type": "nominal", "axis": null, "sort": {"field": "Refugo (kg)", "order": "desc"}}
      }
    }
  ],
  "config": {
    "background": "#ffffff",
    "view": {"stroke": "transparent"},
    "concat": {"spacing": 4},
    "title": {
      "font": "Segoe UI",
      "fontSize": 11,
      "fontWeight": "bold",
      "color": "white",
      "background": "#dc2626",
      "frame": "group"
    }
  }
}
```

---

## 📇 5. Painel Superior com KPIs Excel (Cards Corporativos)

Mapeando em um grid horizontal elegante de Deneb, com cores de status dinâmicas que imitam as abas de formatação condicional profissionais do Excel Spreadsheet.

### 📌 Campos a arrastar para o Dataset do Deneb:
Crie um resumo puxando as medidas globais de:
*   `Produção (kg)` (Soma Total de Produção)
*   `Refugo (kg)` (Soma Total de Refugo)
*   `Total Processado (kg)` (Soma de Produção + Refugo)
*   `Perda %` (Soma de Refugo dividida por Total Geral)

### 💻 Código JSON (Especificação Deneb):
```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "description": "Cards de KPI Resumo Corporativo estilo Grades Excel usando Deneb",
  "data": {"name": "dataset"},
  "hconcat": [
    {
      "width": 170,
      "height": 70,
      "layer": [
        {
          "mark": {"type": "rect", "cornerRadius": 8, "stroke": "#cbd5e1", "strokeWidth": 1, "color": "#ffffff"},
          "encoding": {
            "x": {"value": 0}, "y": {"value": 0}, "x2": {"value": 170}, "y2": {"value": 70}
          }
        },
        {
          "mark": {"type": "rect", "color": "#107c41", "cornerRadius": 4},
          "encoding": {
            "x": {"value": 0.5}, "x2": {"value": 5.5}, "y": {"value": 0.5}, "y2": {"value": 69.5}
          }
        },
        {"mark": {"type": "text", "align": "left", "dx": 15, "dy": 20, "font": "Segoe UI", "fontSize": 10, "fontWeight": "bold", "color": "#64748b", "text": "PRODUÇÃO LÍQUIDA (KG)"}},
        {"mark": {"type": "text", "align": "left", "dx": 15, "dy": 45, "font": "Consolas, monospace", "fontSize": 18, "fontWeight": "bold", "color": "#1e293b"}, "encoding": {"text": {"field": "Produção (kg)", "type": "quantitative", "format": ",.0f"}}}
      ]
    },
    {
      "width": 170,
      "height": 70,
      "layer": [
        {
          "mark": {"type": "rect", "cornerRadius": 8, "stroke": "#cbd5e1", "strokeWidth": 1, "color": "#ffffff"},
          "encoding": {
            "x": {"value": 0}, "y": {"value": 0}, "x2": {"value": 170}, "y2": {"value": 70}
          }
        },
        {
          "mark": {"type": "rect", "color": "#f59e0b", "cornerRadius": 4},
          "encoding": {
            "x": {"value": 0.5}, "x2": {"value": 5.5}, "y": {"value": 0.5}, "y2": {"value": 69.5}
          }
        },
        {"mark": {"type": "text", "align": "left", "dx": 15, "dy": 20, "font": "Segoe UI", "fontSize": 10, "fontWeight": "bold", "color": "#64748b", "text": "REFUGO ACUMULADO (KG)"}},
        {"mark": {"type": "text", "align": "left", "dx": 15, "dy": 45, "font": "Consolas, monospace", "fontSize": 18, "fontWeight": "bold", "color": "#b45309"}, "encoding": {"text": {"field": "Refugo (kg)", "type": "quantitative", "format": ",.0f"}}}
      ]
    },
    {
      "width": 170,
      "height": 70,
      "layer": [
        {
          "mark": {"type": "rect", "cornerRadius": 8, "stroke": "#cbd5e1", "strokeWidth": 1, "color": "#ffffff"},
          "encoding": {
            "x": {"value": 0}, "y": {"value": 0}, "x2": {"value": 170}, "y2": {"value": 70}
          }
        },
        {
          "mark": {"type": "rect", "color": "#0284c7", "cornerRadius": 4},
          "encoding": {
            "x": {"value": 0.5}, "x2": {"value": 5.5}, "y": {"value": 0.5}, "y2": {"value": 69.5}
          }
        },
        {"mark": {"type": "text", "align": "left", "dx": 15, "dy": 20, "font": "Segoe UI", "fontSize": 10, "fontWeight": "bold", "color": "#64748b", "text": "TOTAL PROCESSADO (KG)"}},
        {"mark": {"type": "text", "align": "left", "dx": 15, "dy": 45, "font": "Consolas, monospace", "fontSize": 18, "fontWeight": "bold", "color": "#0369a1"}, "encoding": {"text": {"field": "Total Processado (kg)", "type": "quantitative", "format": ",.0f"}}}
      ]
    },
    {
      "width": 170,
      "height": 70,
      "layer": [
        {
          "mark": {"type": "rect", "cornerRadius": 8, "stroke": "#cbd5e1", "strokeWidth": 1, "color": "#ffffff"},
          "encoding": {
            "x": {"value": 0}, "y": {"value": 0}, "x2": {"value": 170}, "y2": {"value": 70}
          }
        },
        {
          "mark": {"type": "rect", "color": "#ef4444", "cornerRadius": 4},
          "encoding": {
            "x": {"value": 0.5}, "x2": {"value": 5.5}, "y": {"value": 0.5}, "y2": {"value": 69.5}
          }
        },
        {"mark": {"type": "text", "align": "left", "dx": 15, "dy": 20, "font": "Segoe UI", "fontSize": 10, "fontWeight": "bold", "color": "#64748b", "text": "ÍNDICE PERDA GLOBAL"}},
        {"mark": {"type": "text", "align": "left", "dx": 15, "dy": 45, "font": "Consolas, monospace", "fontSize": 18, "fontWeight": "bold", "color": "#b91c1c"}, "encoding": {"text": {"field": "Perda %", "type": "quantitative", "format": ".2%"}}}
      ]
    }
  ],
  "config": {
    "background": "#ffffff",
    "view": {"stroke": "transparent"},
    "concat": {"spacing": 12}
  }
}
```

---

## 💡 Dicas de Ajustes finos no Deneb:

1. **Classificação:** Se você quiser ordenar os registros diretamente por colunas específicas, você pode fazer isso arrastando a coluna para o painel de classificação nativo do Power BI no próprio cartão de dados ou ajustando os blocos `"sort"` presentes nos eixos `y` da especificação JSON acima.
2. **Largura Dinâmica (Responsividade):** Definimos `"width": "container"` em contêineres principais caso você deseje que o visual preencha horizontalmente todo o espaço disponível na sua tela de relatório do Power BI. Ajuste a propriedade `"width"` de cada coluna nominal (`hconcat`) individual para sanar qualquer corte de texto dependendo da resolução do dispositivo final.
3. **Seleção e Cross-Filtering:** Os dados clicados nas tabelas e gráficos gerados pelo Deneb acionam nativamente o cross-filtering das demais visões e cards presentes no seu painel geral de relatórios do Power BI!
