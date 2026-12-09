# Bússola-Roleta Estóica

Aplicação web estática interativa que simula uma bússola em SVG para sortear um dos quatro filósofos estóicos e exibir uma reflexão correspondente.

## O que o projeto faz

Ao acionar o botão central (**Girar**) da bússola:

1. **Sorteio e rotação da agulha**: `computeNextSpin` escolhe aleatoriamente um dos quatro filósofos cardeais, calcula de 3 a 6 voltas completas no sentido horário com um pequeno desvio angular (*jitter* de até ±12°) e anima a agulha com um leve *overshoot* ao parar (respeitando `prefers-reduced-motion`).
2. **Carregamento das frases por filósofo**: `loadQuotesForPhilosopher` busca e faz o *parsing* (RFC 4180, com suporte a BOM UTF-8 e normalização de acentos/aliases) do arquivo CSV correspondente ao filósofo sorteado.
3. **Sorteio sem repetição imediata**: `drawQuoteForPhilosopher` seleciona uma frase ainda não exibida no ciclo atual do autor; quando todas já foram mostradas, reinicia o ciclo evitando repetir imediatamente a última frase exibida.

### Filósofos e pontos cardeais

| Direção | Ângulo | Filósofo | Arquivo CSV | Frases |
| :--- | :---: | :--- | :--- | :---: |
| Norte (`N`) | `0°` | Marco Aurélio | `marco-aurelio.csv` | 23 |
| Leste (`L`) | `90°` | Epíteto | `epiteto.csv` | 27 |
| Sul (`S`) | `180°` | Zenão | `zenon.csv` | 22 |
| Oeste (`O`) | `270°` | Sêneca | `seneca.csv` | 27 |

## Estrutura do projeto

```text
.
├── index.html              # Página principal e SVG da bússola
├── styles.css              # Estilos visuais e estados da bússola/citação
├── src/
│   ├── app.js              # Inicialização da UI, animação da agulha e exibição das frases
│   ├── compass.js          # Cálculo de ângulos, quadrantes e próximo giro
│   ├── csv.js              # Parser CSV (RFC 4180) e validação de cabeçalho
│   ├── philosophers.js     # Definição dos filósofos cardeais e normalização de nomes
│   └── quotes.js           # Carregamento por CSV, agrupamento e sorteio sem repetição
├── scripts/
│   └── serve.mjs           # Servidor HTTP local em Node.js (porta padrão 4173)
├── tests/
│   ├── compass.test.js     # Testes de ângulos, quadrantes e giros
│   ├── csv.test.js         # Testes do parser CSV e dos arquivos CSV do repositório
│   └── quotes.test.js      # Testes de carregamento e sorteio de frases
├── marco-aurelio.csv       # Frases de Marco Aurélio
├── epiteto.csv             # Frases de Epíteto
├── zenon.csv               # Frases de Zenão
├── seneca.csv              # Frases de Sêneca
├── package.json            # Scripts npm (sem dependências externas)
└── firebase.json           # Configuração de deploy no Firebase Hosting
```

## Como executar localmente

Requisitos: **Node.js** (ES Modules e `node --test`). Não há dependências externas para instalar.

```bash
npm run dev
```

A aplicação ficará disponível em `http://127.0.0.1:4173` (é possível alterar a porta via variável de ambiente `PORT`).

## Testes

Para executar a suíte de testes unitários com `node --test`:

```bash
npm test
```

Para executar com relatório de cobertura:

```bash
npm run test:coverage
```

## Deploy

O projeto possui configuração para **Firebase Hosting** em `firebase.json` (site `bussola-estoica`, projeto padrão `nova-acropole-pampulha` em `.firebaserc`), servindo os arquivos estáticos diretamente da raiz e ignorando arquivos de desenvolvimento (`tests/`, `scripts/`, `docs/`, etc.).
