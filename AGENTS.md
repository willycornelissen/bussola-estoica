# Antigravity App + EGM + ECC Enxuto

Diretrizes do workspace para desenvolvimento assistido por IA no **Antigravity App** (e CLI `agy`).

---

## 1. Princípios Fundamentais

1. **Design First (EGM Global)** — Use `/egm-brainstorm` (ou `/grill-me`) e `/egm-draft` para specs em `docs/designs/`, estressando com `/egm-review` (subagentes *Goldfish* sem viés) antes de codificar.
2. **Planejamento Nativo (Antigravity)** — Use `/plan` (arquitetura *Plan/Execute* em dois modelos) ou `/boost` para transformar a spec aprovada em execução.
3. **Execução Enxuta (ECC Core + Stack)** — Aplique TDD (`tdd-guide` / `tdd-workflow`, cobertura $\ge 80\%$) e audite código com `code-reviewer` e `security-reviewer` + especialistas da stack escolhida.
4. **Guardrails Determinísticos** — `.agents/hooks.json` + `.agents/hooks/guardrails.py` validam comandos e escrita de arquivos via `PreToolUse` (sem depender apenas de memória de prompt).
5. **Imutabilidade e Código Compacto** — Prefira funções puras, dados imutáveis, funções $< 50$ linhas e arquivos entre 200–400 linhas (máximo 800).

---

## 2. Arquitetura em Duas Camadas

| Camada | Localização | Conteúdo | Escopo |
| :--- | :--- | :--- | :--- |
| **Global** | `~/.gemini/config/` | Plugin **EGM** (`plugins/egm/`), plugins nativos (`chrome-devtools-plugin`, `figma`, `firebase`, `stitch`, etc.) | Todos os projetos |
| **Projeto** | `.agents/` | **ECC Core Enxuto** (6 agentes, 7 skills, 6 rules) + perfil opcional de `--stack` + `hooks.json` | Este repositório |

> **Manutenção de orçamento de contexto**: Não despeje dezenas de stacks em `.agents/`. Para adicionar ou revisar componentes por evidência do repositório, use a skill `agent-sort`.

---

## 3. Catálogo Ativo

### 3.1. ECC Core do Projeto (`.agents/`)
- **Agentes (6)**: `tdd-guide`, `code-reviewer`, `security-reviewer`, `build-error-resolver`, `silent-failure-hunter`, `refactor-cleaner`.
- **Skills (7)**: `tdd-workflow`, `coding-standards`, `verification-loop`, `git-workflow`, `api-design`, `plan-canvas`, `agent-sort`.
- **Rules (6)**: `common-coding-style`, `common-security`, `common-testing`, `common-git-workflow`, `common-code-review`, `common-development-workflow`.
- **Hooks**: `.agents/hooks.json` executando `.agents/hooks/guardrails.py` em `PreToolUse` (`run_command`, `write_file`, `edit_file`).

### 3.2. EGM Global (`~/.gemini/config/plugins/egm/`)
- **Skills**: `/egm-brainstorm`, `/egm-draft`, `/egm-review`, `/egm-resolve`, `/egm-drift-report`, `/egm-bootstrap`.
- **Subagentes Goldfish**: `egm-zoom-out`, `egm-comprehension`, `egm-design`, `egm-codebase-details`, `egm-style`, `egm-structural`, `egm-implementation-readiness`, `egm-inventive-catalyst`, `egm-synthesizer`, `egm-bootstrap-orchestrator`.

### 3.3. Recursos Nativos do Antigravity App
- `/grill-me` (entrevista para decisões ambíguas), `/plan` (planejamento em dois modelos), `/boost` (raciocínio profundo), `/goal` (ciclos autônomos longos), `/teamwork` (swarm coordenado), `/browser` (validação visual em UI), `/compact` (compressão de contexto), `/learn` (persistência de aprendizados), `/schedule` (rotinas periódicas).

---

## 4. Ciclo de Vida (EGM + Antigravity + ECC Enxuto)

```mermaid
flowchart TD
    A["Ideia / Requisito"] --> B["/egm-brainstorm ou /grill-me"]
    B --> C["/egm-draft (docs/designs/*.md + plan-canvas)"]
    C --> D["/egm-review (Goldfish Swarm Global)"]
    D --> E["/plan ou /boost (Antigravity Nativo)"]
    E --> F["TDD + Stack ECC + hooks.json (PreToolUse)"]
    F --> G["/browser + chrome-devtools + security-reviewer"]
    G --> H["/egm-drift-report + Commit / PR"]
```
