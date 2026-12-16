# Portfólio — Matheus Farias

Portfólio pessoal de **Matheus Farias** — Product Designer & Desenvolvedor Front-End (Vue 3, TypeScript, WordPress e Design Systems).

## Projetos em destaque

- **SmartEye · Muralha Paulista (PMSP)** — Videomonitoramento tático e reconhecimento facial desenvolvidos na HEX360 (`/smarteye`)
- **Skyviewer** — Plataforma de geointeligência 3D e monitoramento territorial (`/skyviewer`)
- **Cozybed** — E-commerce e customizador 3D em tema Shopify customizado (`/cozybed`)
- **Vértice Agro** — Central de análise de crédito rural com score da carteira, dossiê do produtor (Agrocheck), mapas com CAR/satélite e propostas (`/vertice-agro`)

## Estrutura

- `dist/` — Páginas estáticas, estilos, scripts e assets otimizados do portfólio.
- `api/ask.js` — Função serverless na Vercel (`POST /api/ask`) para o assistente de IA do portfólio.
- `server.js` — Servidor Node.js local com suporte a URLs limpas, compressão Brotli/Gzip, ETag e streaming de mídia.
- `vercel.json` — Configuração de rotas limpas e cabeçalhos de cache para deploy na Vercel.

## Execução local

```bash
node server.js
```
