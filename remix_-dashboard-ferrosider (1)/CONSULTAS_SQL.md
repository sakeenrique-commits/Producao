# 🗄️ Consultas SQL com Nomenclaturas Exatas do Deneb (Ferrosider)

Este guia prático fornece as consultas SQL prontas para o seu banco de dados (PostgreSQL/SQL Server). Elas foram reestruturadas para que as colunas retornadas tenham **exatamente as mesmas nomenclaturas e formatos de dados** especificados no guia `DENEB_POWER_BI.md`. 

Dessa forma, você poderá importar as tabelas diretamente no Power BI e arrastar os campos para o visual do Deneb sem precisar renomear colunas ou criar medidas adicionais!

---

## 🎯 Por que as nomenclaturas estão exatas?
1. **Sem Medidas Extras:** Os nomes como `"Produção (kg)"`, `"Refugo (kg)"`, `"Total Processado (kg)"` e `"Perda %"` saem prontos do banco de dados.
2. **Formatação Dinâmica de Porcentagem:** O campo `"Perda %"` foi alterado para retornar a divisão decimal direta (ex: `0.0245` em vez de `2.45`). Isso é o padrão ideal, permitindo que a linguagem **Vega-Lite** (`".2%"`) e o formato nativo do **Power BI** reconheçam a porcentagem perfeitamente, sem multiplicar por 100 duas vezes.

---

## 📊 1. Produção por Departamento (Estilo Excel Corporativo)
*   **Campos de Saída Exatos:** `Departamento` (Texto), `Produção (kg)` (Inteiro/Decimal), `Refugo (kg)` (Inteiro/Decimal), `Total Processado (kg)` (Inteiro/Decimal), `Perda %` (Decimal de precisão entre 0 e 1).

```sql
WITH ordens AS (
    SELECT
        ordem_producao.fil_id,
        ordem_producao.opd_id,
        ordem_producao.opd_numero
    FROM ordem_producao
    WHERE ordem_producao.fil_id = 1
      AND ordem_producao.opd_situacao = 4 
),
apontamentos_base AS (
    SELECT
        ordem_prod_apontamento.opd_id,
        ordem_prod_apontamento.ccu_id,
        ordem_prod_apontamento.ati_id,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 1 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS soma_prod_conforme,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 5 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS soma_refugo_apara
    FROM ordem_prod_apontamento
    WHERE ordem_prod_apontamento.apt_tipo IN (1, 5)
      AND ordem_prod_apontamento.mtp_id IS NULL
      AND CAST(ordem_prod_apontamento.apt_datahora AS DATE) = '2026-05-21'::DATE
    GROUP BY 1, 2, 3
)
SELECT 
    COALESCE(NULLIF(cc.ccu_descricao, ''), atv.ati_descricao) AS "Departamento",
    SUM(a.soma_prod_conforme) AS "Produção (kg)",
    SUM(a.soma_refugo_apara) AS "Refugo (kg)",
    SUM(a.soma_prod_conforme + a.soma_refugo_apara) AS "Total Processado (kg)",
    (SUM(a.soma_refugo_apara) / NULLIF(SUM(a.soma_prod_conforme + a.soma_refugo_apara), 0))::NUMERIC AS "Perda %"
FROM apontamentos_base a
JOIN ordens o ON a.opd_id = o.opd_id
LEFT JOIN centro_custo cc ON a.ccu_id = cc.ccu_id
LEFT JOIN atividade atv ON a.ati_id = atv.ati_id
GROUP BY COALESCE(NULLIF(cc.ccu_descricao, ''), atv.ati_descricao)
ORDER BY "Departamento" ASC;
```

---

## ⚙️ 2. Produção por Máquina / Ativo (Com Alertas Excel)
*   **Campos de Saída Exatos:** `Máquina` (Texto), `Produção (kg)` (Decimal), `Refugo (kg)` (Decimal), `Total Processado (kg)` (Decimal), `Perda %` (Decimal entre 0 e 1).
*   *Métricas adicionais incluídas para suporte de análise de ativos:* `Qtd. Paradas`, `Tempo Parado (h)`, `Tempo Trabalhado (h)`.

```sql
WITH ordens AS (
    SELECT
        ordem_producao.fil_id,
        ordem_producao.opd_id
    FROM ordem_producao
    WHERE ordem_producao.fil_id = 1
),
apontamentos AS (
    SELECT
        ordem_prod_apontamento.ite_id_imobilizado,
        item_imobilizado.ite_numero,
        item_imobilizado.ite_descricao,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 1 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS soma_prod_conforme,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 5 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS soma_refugo_apara,
        COUNT(CASE WHEN ordem_prod_apontamento.mtp_id IS NOT NULL THEN 1 END) AS contagem_paradas,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 3 THEN ordem_prod_apontamento.apt_tempototal ELSE 0 END) AS tempo_parada,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 2 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS tempo_trabalhado
    FROM ordem_prod_apontamento
    JOIN ordens ON ordem_prod_apontamento.opd_id = ordens.opd_id
    LEFT JOIN item item_imobilizado ON ordem_prod_apontamento.ite_id_imobilizado = item_imobilizado.ite_id
    WHERE ordem_prod_apontamento.apt_tipo IN (1, 2, 3, 5)
      AND CAST(ordem_prod_apontamento.apt_datahora AS DATE) = '2026-05-21'::DATE
    GROUP BY 1, 2, 3
)
SELECT 
    COALESCE(a.ite_descricao, 'SEM IMOBILIZADO') AS "Máquina",
    SUM(a.soma_prod_conforme) AS "Produção (kg)",
    SUM(a.soma_refugo_apara) AS "Refugo (kg)",
    SUM(a.soma_prod_conforme + a.soma_refugo_apara) AS "Total Processado (kg)",
    (SUM(a.soma_refugo_apara) / NULLIF(SUM(a.soma_prod_conforme + a.soma_refugo_apara), 0))::NUMERIC AS "Perda %",
    SUM(a.contagem_paradas) AS "Qtd. Paradas",
    ROUND(SUM(a.tempo_parada) / 60.0, 2) AS "Tempo Parado (h)",
    ROUND(SUM(a.tempo_trabalhado) / 60.0, 2) AS "Tempo Trabalhado (h)"
FROM apontamentos a
GROUP BY a.ite_id_imobilizado, a.ite_descricao
ORDER BY "Produção (kg)" DESC;
```

---

## 🏆 3. TOP 10 OPs - Maior Produtividade (Com Micro-Gráfico Horizontal)
*   **Campos de Saída Exatos:** `OP` (Texto), `Setor` (Texto representando o Setor/Departamento), `Produção (kg)` (Decimal).

```sql
WITH ordens AS (
    SELECT
        ordem_producao.fil_id,
        ordem_producao.opd_id,
        ordem_producao.opd_numero
    FROM ordem_producao
    WHERE ordem_producao.fil_id = 1
),
apontamentos_base AS (
    SELECT
        ordem_prod_apontamento.opd_id,
        ordem_prod_apontamento.ccu_id,
        ordem_prod_apontamento.ati_id,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 1 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS soma_prod_conforme
    FROM ordem_prod_apontamento
    WHERE ordem_prod_apontamento.apt_tipo = 1
      AND ordem_prod_apontamento.mtp_id IS NULL
      AND CAST(ordem_prod_apontamento.apt_datahora AS DATE) = '2026-05-21'::DATE
    GROUP BY 1, 2, 3
)
SELECT 
    o.opd_numero::TEXT AS "OP",
    COALESCE(NULLIF(cc.ccu_descricao, ''), atv.ati_descricao) AS "Setor",
    SUM(a.soma_prod_conforme) AS "Produção (kg)"
FROM apontamentos_base a
JOIN ordens o ON a.opd_id = o.opd_id
LEFT JOIN centro_custo cc ON a.ccu_id = cc.ccu_id
LEFT JOIN atividade atv ON a.ati_id = atv.ati_id
GROUP BY o.opd_numero, COALESCE(NULLIF(cc.ccu_descricao, ''), atv.ati_descricao)
ORDER BY "Produção (kg)" DESC
LIMIT 10;
```

---

## 🚨 4. TOP 10 OPs - Maior Refugo (% Perda Crítica)
*   **Campos de Saída Exatos:** `OP` (Texto), `Setor` (Texto), `Refugo (kg)` (Decimal), `Perda %` (Decimal entre 0 e 1).

```sql
WITH ordens AS (
    SELECT
        ordem_producao.fil_id,
        ordem_producao.opd_id,
        ordem_producao.opd_numero
    FROM ordem_producao
    WHERE ordem_producao.fil_id = 1
),
apontamentos_base AS (
    SELECT
        ordem_prod_apontamento.opd_id,
        ordem_prod_apontamento.ccu_id,
        ordem_prod_apontamento.ati_id,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 1 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS soma_prod_conforme,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 5 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS soma_refugo_apara
    FROM ordem_prod_apontamento
    WHERE ordem_prod_apontamento.apt_tipo IN (1, 5)
      AND ordem_prod_apontamento.mtp_id IS NULL
      AND CAST(ordem_prod_apontamento.apt_datahora AS DATE) = '2026-05-21'::DATE
    GROUP BY 1, 2, 3
)
SELECT 
    o.opd_numero::TEXT AS "OP",
    COALESCE(NULLIF(cc.ccu_descricao, ''), atv.ati_descricao) AS "Setor",
    SUM(a.soma_refugo_apara) AS "Refugo (kg)",
    (SUM(a.soma_refugo_apara) / NULLIF(SUM(a.soma_prod_conforme + a.soma_refugo_apara), 0))::NUMERIC AS "Perda %"
FROM apontamentos_base a
JOIN ordens o ON a.opd_id = o.opd_id
LEFT JOIN centro_custo cc ON a.ccu_id = cc.ccu_id
LEFT JOIN atividade atv ON a.ati_id = atv.ati_id
GROUP BY o.opd_numero, COALESCE(NULLIF(cc.ccu_descricao, ''), atv.ati_descricao)
ORDER BY "Refugo (kg)" DESC
LIMIT 10;
```

---

## 📇 5. Painel Superior com KPIs Excel (Cards Globais)
*   **Campos de Saída Exatos:** `Produção (kg)` (Decimal), `Refugo (kg)` (Decimal), `Total Processado (kg)` (Decimal), `Perda %` (Decimal entre 0 e 1).
*   *Esta consulta gera apenas uma linha com os totais de tudo, perfeita para alimentar os Cards de KPI superior:*

```sql
WITH ordens AS (
    SELECT
        ordem_producao.fil_id,
        ordem_producao.opd_id
    FROM ordem_producao
    WHERE ordem_producao.fil_id = 1
),
apontamentos_base AS (
    SELECT
        ordem_prod_apontamento.opd_id,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 1 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS soma_prod_conforme,
        SUM(CASE WHEN ordem_prod_apontamento.apt_tipo = 5 THEN ordem_prod_apontamento.apt_quantidade ELSE 0 END) AS soma_refugo_apara
    FROM ordem_prod_apontamento
    JOIN ordens ON ordem_prod_apontamento.opd_id = ordens.opd_id
    WHERE ordem_prod_apontamento.apt_tipo IN (1, 5)
      AND ordem_prod_apontamento.mtp_id IS NULL
      AND CAST(ordem_prod_apontamento.apt_datahora AS DATE) = '2026-05-21'::DATE
    GROUP BY 1
)
SELECT 
    SUM(soma_prod_conforme) AS "Produção (kg)",
    SUM(soma_refugo_apara) AS "Refugo (kg)",
    SUM(soma_prod_conforme + soma_refugo_apara) AS "Total Processado (kg)",
    (SUM(soma_refugo_apara) / NULLIF(SUM(soma_prod_conforme + soma_refugo_apara), 0))::NUMERIC AS "Perda %"
FROM apontamentos_base;
```

---

## 💡 Como aplicar isso perfeitamente no Power BI

1. No Power BI Desktop, clique em **Obter dados / Get Data** e selecione **Banco de dados do PostgreSQL** (ou SQL Server).
2. Escreva as credenciais do seu servidor e abra a seção de **Opções Avançadas**.
3. Copie uma das consultas acima correspondente ao visual que quer configurar e cole-a no SQL Command text.
4. Clique em carregar. No painel de dados, você verá a tabela carregada exatamente com o nome dos campos solicitados (ex: `OP`, `Perda %`, `Produção (kg)`).
5. Agora é só arrastar essas colunas para a seção **Dataset** do visual do Deneb e colar o JSON do guia `DENEB_POWER_BI.md` correspondente. Pronto! Tudo funcionará sem nenhum erro de mapeamento!
