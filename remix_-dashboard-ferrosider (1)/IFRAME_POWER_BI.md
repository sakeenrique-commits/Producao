# Guia de Resolução e Integração por iFrame no Power BI

Se o seu iFrame apresentou o erro **"Não encontrado" (Page not found)** ou o erro **"403"**, este guia explica os problemas e fornece a fórmula DAX definitiva e simples, imune a erros de digitação e aspas.

---

## 🔍 Entendendo os Três Possíveis Erros

### 1. O erro "403 - Isto é um erro" (com o logo do Google)
*   **O que aconteceu:** Você tentou colocar o link de desenvolvimento (`ais-dev-...`).
*   **Por que deu erro:** O link de desenvolvimento é estritamente privado e seguro. Ele exige que você esteja logado na sua conta do Google AI Studio diretamente naquele navegador. Como o Power BI Desktop roda isolado, o Google bloqueia o acesso por segurança (Erro 403 Forbidden).
*   **A correção:** **Sempre utilize o link público do aplicativo compartilhado (`ais-pre-...`)**, que é projetado especificamente para integrações públicas e iFrames.

### 2. O erro "Não Encontrado" (Page not found) com o link `ais-pre-...`
*   **O que aconteceu:** O link público do aplicativo compartilhado (`ais-pre-...`) ainda não está ativo nos servidores do Google Cloud.
*   **Por que deu erro:** A URL `ais-pre-...` **não existe e não está ativa** até que você publique/compartilhe o projeto pela primeira vez! Antes de clicar no botão "Compartilhar", qualquer tentativa de carregar esse link (seja no navegador comum ou no Power BI) resultará em "Page not found (404)". 
*   **A correção:** **Você precisa clicar no botão "Compartilhar" (Share) no canto superior direito do Google AI Studio** para publicar o app. Isso ativará a URL pública e tudo funcionará imediatamente!

### 3. O erro "Recusou a se conectar" (Refused to connect) no Power BI Desktop
*   **O que aconteceu:** O Power BI Desktop roda localmente na sua máquina e gera os visuais de iFrame usando um protocolo interno chamado `ms-pbi://` (diferente da versão Web que roda em `app.powerbi.com`).
*   **Por que deu erro:** A política padrão de segurança de iFrames (CSP) bloqueava origens não listadas explicitamente.
*   **A correção:** **Já corrigimos o servidor do app!** Modificamos os cabeçalhos de resposta para liberar expressamente as origens `https://*.powerbi.com`, `ms-pbi://*` e adicionamos um fallback definitivo `*` para que o painel carregue perfeitamente tanto no Power BI Desktop quanto no Power BI Web (Service).

---

## 📢 SIM! Você Precisa Publicar o Projeto no AI Studio!

Para que o link público funcione no Power BI ou com outras pessoas, você deve publicar o projeto para criar a infraestrutura dele no Google Cloud.

### Siga estes passos simples para ativar o link:
1. No canto superior direito da tela do **Google AI Studio** (onde você está programando), localize e clique no botão azul **Compartilhar (Share)** ou **Publicar (Publish / Update)**.
2. Siga as orientações da tela para confirmar a criação/atualização da versão compartilhada do seu aplicativo.
3. Assim que a publicação for concluída, o link público `https://ais-pre-n4xmlslqawmmcrrs37jm2n-28563756752.us-east1.run.app` estará **oficialmente ativo e no ar**!
4. Para testar, copie e cole este endereço no seu navegador normal: `https://ais-pre-n4xmlslqawmmcrrs37jm2n-28563756752.us-east1.run.app/?tab=accumulated`. Se o painel carregar com sucesso, ele também funcionará de forma perfeita no Power BI!

---

## 🛠️ A Solução Definitiva e Ultra Segura (Sem Variáveis e Sem Erros de Copiar/Colar)

Para evitar de vez que o link se quebre ou que as aspas deem erro ao colar, redesenhamos a fórmula de forma direta usando apenas a concatenação comercial (`&`). 

Essa estrutura divide a URL em partes curtas e separadas. O Power BI junta os blocos de forma perfeita e contínua em uma única string na memória, **completamente imune a quebras de linha automáticas e sem aspas duplicadas que bugam o editor**.

### 📋 Código DAX Corrigido (Copie e Cole Exatamente Isto):

Crie uma **Nova Medida (New Measure)**, apague todo o conteúdo atual dela e cole exatamente as linhas abaixo:

```dax
Iframe_App_Industrial = 
"<iframe src='https://" & 
"ais-pre-n4xmlslqawmmcrrs37jm2n-28563756752.us-east1.run.app" & 
"?tab=accumulated' " & 
"style='width:100%; height:100%; min-height:850px; border:none; border-radius:12px;' " & 
"allow='fullscreen'></iframe>"
```

> 💡 **Por que isso funciona 100% sem erros?**
> *   **Sem novas linhas no link:** O link básico fica quebrado em aspas separadas e o caractere `&` junta eles dinamicamente. Mesmo que o editor do Power BI quebre a visualização, o link final é montado de forma retilínea e contínua por trás das telas.
> *   **Aspas simples simples (`'`):** O HTML usa aspas simples para os atributos (`src='...'`), o que significa que cada linha do DAX abre e fecha apenas com uma aspa dupla normal (`"`), sem precisar duplicá-las ou triplicá-las.
> *   **Sem comandos complexos:** Não usa `VAR` nem `RETURN`, o que elimina erros de delimitação de variáveis do compilador.

---

## 🚀 Como Aplicar Passo a Passo no Power BI

1. No seu Power BI Desktop, vá na guia **Modelagem (Modeling)** ou **Página Inicial (Home)** e clique em **Nova Medida (New Measure)**.
2. Apague completamente qualquer texto existente no campo de fórmula.
3. Copie o bloco de código DAX acima (`Iframe_App_Industrial = ...`) e cole no editor.
4. Clique no **botão de confirmar (✓)** à esquerda da fórmula.
5. No painel de **Dados (Data)**, clique em cima do nome da medida criada (`Iframe_App_Industrial`).
6. Na aba superior **Ferramentas de Medida (Measure Tools)**, altere a **Categoria de Dados (Data Category)** para **Endereço Web (Web URL)**.
7. Adicione ou selecione o visual customizado **HTML Content** na página do seu relatório.
8. Arraste a medida `Iframe_App_Industrial` para o campo **Values** do visual.

Pronto! O aplicativo será exibido em tela cheia de forma integrada, dinâmica e 100% funcional diretamente na aba da Visão de Planilha/Tabela Acumulada!
