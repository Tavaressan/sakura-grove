# Module Test Map — Auto-Gerado

Gerado pela auto-detecção do Vetor (runtime: **node**, npm).
Revise os comandos: eles são executados de forma headless pelo `fix` e pelo `ship`.

---

## Comandos por módulo

| Módulo | Comando headless | Notas |
|--------|------------------|-------|
| `root` | `npm run validate` | Módulo raiz: lint + typecheck + build de produção (sem suíte de testes unitários ainda). Instalação limpa: `npm ci` |

## Detecção de módulo por arquivos alterados

| Prefixo do path | Módulo |
|-----------------|--------|
| `./` | `root` |

## Regras de execução

### Exclusões obrigatórias
Todo `find`/`grep` executado pelas skills deve excluir:
`.claude/worktrees/*`, `node_modules/`, `target/`, `build/`, `dist/`, `.venv/`, `__pycache__/`.
