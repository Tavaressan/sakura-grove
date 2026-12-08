# Module Test Map — Auto-Gerado

Gerado pela auto-detecção do Vetor (runtime: **unknown**).
Revise os comandos: eles são executados de forma headless pelo `fix` e pelo `ship`.

---

## Comandos por módulo

| Módulo | Comando headless | Notas |
|--------|------------------|-------|
| `root` | `AJUSTE: comando de teste não detectado` | Módulo raiz (sem suíte de testes) |

## Detecção de módulo por arquivos alterados

| Prefixo do path | Módulo |
|-----------------|--------|
| `./` | `root` |

## Regras de execução

### Exclusões obrigatórias
Todo `find`/`grep` executado pelas skills deve excluir:
`.claude/worktrees/*`, `node_modules/`, `target/`, `build/`, `dist/`, `.venv/`, `__pycache__/`.
