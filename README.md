# Desenvolvimento Assistido por IA: Antigravity App + EGM + ECC Enxuto

Template modular para iniciar projetos com **Antigravity App**, **EGM (*Elephant-Goldfish Model*)** em escopo global e **ECC (*Everything Claude Code*) enxuto por stack**, com **guardrails determinísticos via `hooks.json`**.

---

## 1. Visão Geral da Arquitetura (v2)

```mermaid
flowchart TD
    subgraph Global["1. Instalação Global (~/.gemini/config/)"]
        G_EGM["Plugin EGM (/egm-brainstorm, /egm-draft, /egm-review, /egm-drift-report)"]
        G_ANT["Nativos Antigravity (/plan, /grill-me, /boost, /goal, /browser, /compact, /learn)"]
    end

    subgraph Repo["2. Projeto Criado com new-dev-ai --stack"]
        P_CORE[".agents/ Core (6 agentes, 7 skills, 6 rules)"]
        P_STACK["+ Perfil da Stack (go | ts-react | node-backend | python | rust)"]
        P_HOOKS["+ hooks.json + guardrails.py (PreToolUse)"]
        P_DOCS["+ docs/designs/ (Specs EGM)"]
    end

    subgraph Flow["3. Fluxo de Desenvolvimento"]
        F1["Ideia -> /egm-brainstorm ou /grill-me"] --> F2["/egm-draft + /egm-review (Goldfish)"]
        F2 --> F3["/plan ou /boost -> TDD + hooks.json"]
        F3 --> F4["code-reviewer + security-reviewer + /browser"]
        F4 --> F5["/egm-drift-report + PR"]
    end

    Global --> Flow
    Repo --> Flow
```

---

## 2. Estrutura do Repositório Template

```text
.
├── .agents/                      # Núcleo enxuto copiado para todo novo projeto
│   ├── agents/                   # 6 agentes agnósticos (TDD, revisão, segurança, build, cleanup)
│   ├── skills/                   # 7 skills essenciais (tdd-workflow, verification-loop, etc.)
│   ├── rules/                    # 6 regras comuns (estilo, segurança, testes, git, review, workflow)
│   ├── hooks/
│   │   └── guardrails.py         # Validador determinístico PreToolUse (Python 3 stdlib)
│   └── hooks.json                # Registro nativo de hooks do Antigravity
├── stacks/                       # Perfis modulares injetados via --stack no CLI
│   ├── go/                       # go-reviewer, go-build-resolver, golang-*
│   ├── ts-react/                 # typescript/react reviewers, a11y, vite, frontend-*
│   ├── node-backend/             # typescript/database/perf reviewers, nestjs, prisma, postgres, redis
│   ├── python/                   # python/fastapi/database reviewers, python-*, fastapi-*
│   └── rust/                     # rust-reviewer, rust-build-resolver, rust-*
├── global/
│   └── plugins/
│       └── egm/                  # Plugin EGM (instalado 1x em ~/.gemini/config/plugins/egm/)
├── scripts/
│   └── setup-global.sh           # Instala/atualiza o EGM no escopo global do Antigravity
├── docs/
│   └── designs/                  # Diretório padrão para Design Docs do EGM
├── app/                          # CLI new-dev-ai em Go (removido dos projetos gerados)
├── AGENTS.md                     # Instruções enxutas de orquestração para o Antigravity
└── Antigravity+EGM+ECC.md        # Guia detalhado do ciclo de vida v2
```

---

## 3. Como Começar

### Passo 1: Instalar Skills e Plugins Globais (automático no CLI ou manual)

Ao criar um novo projeto com `new-dev-ai`, o CLI executa automaticamente `scripts/setup-global.sh` para garantir que os plugins e skills globais estejam instalados/atualizados em `~/.gemini/config/` (use `--skip-global-setup` apenas se quiser pular essa etapa).

Para instalar ou atualizar manualmente neste computador sem criar um projeto:

```bash
./scripts/setup-global.sh
```

Isso copia `global/plugins/egm` para `~/.gemini/config/plugins/egm/` (e eventuais diretórios de `global/skills/` para `~/.gemini/config/skills/`), deixando `/egm-brainstorm`, `/egm-draft`, `/egm-review`, `/egm-resolve` e `/egm-drift-report` disponíveis em **todos os seus projetos** sem poluir cada repositório Git.

*(Para simular antes de aplicar, use `./scripts/setup-global.sh --dry-run`.)*

### Passo 2: Criar um Novo Projeto com `new-dev-ai`

Compile o CLI (em um ambiente com Go 1.23+):

```bash
cd app && go build -o new-dev-ai main.go
```

Crie um projeto enxuto apenas com o **Core**:

```bash
./new-dev-ai meu-projeto
```

Ou selecione um ou mais perfis de **stack** disponíveis (`go`, `ts-react`, `node-backend`, `python`, `rust`):

```bash
# Exemplo: backend em Go
./new-dev-ai minha-api --stack go

# Exemplo: full-stack TypeScript (React + Node/Postgres)
./new-dev-ai meu-saas --stack ts-react,node-backend
```

O CLI clona o template, executa `scripts/setup-global.sh` para garantir as skills/plugins globais em `~/.gemini/config/`, mescla apenas as stacks escolhidas em `.agents/`, remove `app/`, `stacks/`, `global/`, `scripts/`, `quickstart.md` e `Antigravity+EGM+ECC.md`, garante `docs/designs/.gitkeep`, inicializa um Git limpo e preserva o `README.md` do template.

---

## 4. O que Vem no Projeto Gerado

### 4.1. Núcleo `.agents/` (19 arquivos de governança + hooks)
* **Agentes (6)**: `tdd-guide`, `code-reviewer`, `security-reviewer`, `build-error-resolver`, `silent-failure-hunter`, `refactor-cleaner`.
* **Skills (7)**: `tdd-workflow`, `coding-standards`, `verification-loop`, `git-workflow`, `api-design`, `plan-canvas`, `agent-sort`.
* **Rules (6)**: `common-coding-style`, `common-security`, `common-testing`, `common-git-workflow`, `common-code-review`, `common-development-workflow`.
* **Guardrails Determinísticos (`.agents/hooks.json` + `.agents/hooks/guardrails.py`)**:
  - Bloqueia `rm -rf` em `/`, `~` e `$HOME`;
  - Bloqueia `git push --force/-f` em `main`/`master`;
  - Bloqueia escrita ou `git commit` em stage de `.env` e `.env.local` (mantendo `.env.example`, `.env.sample`, `.env.template` liberados);
  - Detecta padrões de segredos (chaves privadas, AWS `AKIA...`, GitHub `ghp_`/`github_pat_`, Google `AIza...`, Slack `xox...`).

### 4.2. Recursos Nativos do Antigravity App Recomendados
* **`/grill-me`**: Entrevista rápida para fechar decisões ambíguas durante o brainstorm.
* **`/plan` e `/boost`**: Planejamento nativo em dois modelos (*Plan/Execute*) e modo de raciocínio profundo.
* **`/goal`**: Execução autônoma contínua até passar nos testes e critérios de entrega.
* **`/teamwork`** e **`run_workflow`**: Coordenação paralela para revisões ou tarefas extensas.
* **`/browser`** + plugins globais (`chrome-devtools-plugin`, `figma`, `firebase`, `stitch`): Validação visual, acessibilidade e fluxo E2E real.
* **`/compact`**, **`/learn`** e **`/schedule`**: Gestão de contexto, persistência de aprendizados e tarefas recorrentes.

---

## 5. Fluxo Rápido do Dia a Dia

1. **Conceber**: `/egm-brainstorm <ideia>` (complemente com `/grill-me` se houver ambiguidades).
2. **Especificar**: `/egm-draft` para gerar `docs/designs/<feature>.md` (revise visualmente com `plan-canvas`).
3. **Estressar Spec**: `/egm-review docs/designs/<feature>.md` e resolva apontamentos com `/egm-resolve`.
4. **Planejar e Codificar**: `/plan` (ou `/boost`) seguido do ciclo TDD (`tdd-guide` / `tdd-workflow`).
5. **Auditar e Entregar**: `code-reviewer`, `security-reviewer`, `/browser` (para UI) e `/egm-drift-report docs/designs/<feature>.md` antes do PR.

Para detalhes completos e matriz RACI, consulte [Antigravity+EGM+ECC.md](./Antigravity+EGM+ECC.md).
