# Portfólio — Matheus Farias

Portfólio pessoal de **Matheus Farias** — Desenvolvedor Front-End Júnior (Vue 3, TypeScript, JavaScript e WordPress), com experiência em UX/UI como diferencial.

**Demo:** https://portfolio-omega-ivory-17.vercel.app

![Portfólio — home](docs/screenshot.png)

## Projetos em destaque

- **SmartEye · Muralha Paulista (PMSP)** — Videomonitoramento tático e reconhecimento facial desenvolvidos na HEX360 (`/smarteye`)
- **Skyviewer** — Plataforma de geointeligência 3D e monitoramento territorial (`/skyviewer`)
- **Cozybed** — E-commerce e customizador 3D em tema Shopify customizado (`/cozybed`)
- **Vértice Agro** — Consulta fundiária (CPF/CNPJ/CAR/NIRF), dossiê com Agrocheck, mapa Mapbox com camadas do CAR e esteira de contratos e CPRs (`/vertice-agro`)

## Estrutura

- `dist/` — Páginas estáticas, estilos, scripts e assets otimizados do portfólio.
- `api/ask.js` — Função serverless na Vercel (`POST /api/ask`) para o assistente de IA do portfólio.
- `server.js` — Servidor Node.js local com suporte a URLs limpas, compressão Brotli/Gzip, ETag e streaming de mídia.
- `vercel.json` — Configuração de rotas limpas e cabeçalhos de cache para deploy na Vercel.

## Execução local

```bash
node server.js
```
