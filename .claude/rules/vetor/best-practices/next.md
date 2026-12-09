---
paths:
  - "src/**/*.{ts,tsx}"
  - "next.config.*"
---

> Gerado por `/vetor:stack-practices` a partir da documentação de next@16.5.1 (docs consultadas: v16.4.5) via Context7 em 2026-12-09.
> Conhecimento externo, não um fato observado neste repositório — pode ficar desatualizado.
> Rode `/vetor:stack-practices --refresh` periodicamente. Editável — não sobrescrito sem `--refresh`.

# Melhores práticas — next@16.5.1 (docs: v16.4.5)

- `output: 'export'` gera um site totalmente estático: o `next build` cria a pasta `out` com HTML/CSS/JS. Recursos de servidor do Next.js não são suportados nesse modo ([single-page-applications](https://github.com/vercel/next.js/blob/v16.4.5/docs/01-app/02-guides/single-page-applications.mdx)).
- No modo `export` não há servidor em runtime. Só Route Handlers `GET` são suportados, com o segment config `dynamic` igual a `'force-static'`; servem para gerar HTML, JSON, TXT ou outros arquivos estáticos ([backend-for-frontend](https://github.com/vercel/next.js/blob/v16.4.5/docs/01-app/02-guides/backend-for-frontend.mdx)).
- Para desligar o prerender de um Client Component e carregá-lo só no browser, use `next/dynamic` com `ssr: false`. É útil para libs de terceiros que dependem de `window` ou `document` ([single-page-applications](https://github.com/vercel/next.js/blob/v16.4.5/docs/01-app/02-guides/single-page-applications.mdx)).
