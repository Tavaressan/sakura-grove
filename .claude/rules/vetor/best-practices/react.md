---
paths:
  - "src/**/*.{ts,tsx}"
---

> Gerado por `/vetor:stack-practices` a partir da documentação de react@19.3.1, react-dom@19.3.1 (docs consultadas: v19.3.1) via Context7 em 2026-12-09.
> Conhecimento externo, não um fato observado neste repositório — pode ficar desatualizado.
> Rode `/vetor:stack-practices --refresh` periodicamente. Editável — não sobrescrito sem `--refresh`.

# Melhores práticas — react@19.3.1, react-dom@19.3.1 (docs: v19.3.1)

Fonte: validações do React Compiler no repositório do React.

- Não chame `setState` de forma síncrona no corpo de um effect: causa renders em cascata que podem prejudicar a performance. Vale também para a chamada indireta, por uma função de `useEffectEvent` invocada no effect ([fixture](https://github.com/react/react/blob/v19.3.1/compiler/packages/babel-plugin-react-compiler/src/__tests__/fixtures/compiler/invalid-setState-in-useEffect-via-useEffectEvent.expect.md), [validateNoSetStateInEffects](https://github.com/react/react/blob/v19.3.1/compiler/packages/babel-plugin-react-compiler/docs/passes/46-validateNoSetStateInEffects.md)).
- Em geral, o corpo de um effect deve fazer uma ou ambas: atualizar sistemas externos com o estado mais recente do React, ou assinar um sistema externo e chamar `setState` num callback quando ele mudar ([fixture](https://github.com/react/react/blob/v19.3.1/compiler/packages/babel-plugin-react-compiler/src/__tests__/fixtures/compiler/invalid-setState-in-useEffect-via-useEffectEvent.expect.md)).
- Funções retornadas por `useEffectEvent` não entram no array de dependências, nem os valores que elas capturam. Os argumentos dinâmicos passados na chamada entram ([erros](https://github.com/react/react/blob/v19.3.1/compiler/packages/babel-plugin-react-compiler/src/__tests__/fixtures/compiler/exhaustive-deps/error.exhaustive-deps-effect-events.expect.md), [uso válido](https://github.com/react/react/blob/v19.3.1/compiler/packages/babel-plugin-react-compiler/src/__tests__/fixtures/compiler/exhaustive-deps/exhaustive-deps-effect-events.expect.md)).
- Não declare dependências extras num effect: elas o fazem disparar mais do que deveria, com renders e efeitos colaterais em excesso ([erros](https://github.com/react/react/blob/v19.3.1/compiler/packages/babel-plugin-react-compiler/src/__tests__/fixtures/compiler/exhaustive-deps/error.exhaustive-deps-effect-events.expect.md)).
