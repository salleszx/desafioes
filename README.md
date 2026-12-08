# Desafio ES

Site de treinos do personal **Eder Salles** para os alunos dele.

Todo dia o site sorteia um **desafio** de exercícios sem aparelhos, igual para todos os alunos.
O aluno faz cada exercício na frente da câmera do celular: a IA (MediaPipe, rodando no próprio aparelho,
sem enviar vídeo) confere se cada repetição foi feita do jeito certo, e **só conta as corretas**.
Os pontos entram num **ranking** semanal, mensal e geral.

## Regras

| Regra | Como funciona |
|---|---|
| Desafio do dia | Sorteado automaticamente, de 4 a 6 exercícios, um de cada grupo (cardio, pernas, peito e braços, abdômen), sem repetir o dia anterior quando há alternativa. O Eder pode sortear de novo, trocar exercícios ou travar. |
| Nível do aluno | Iniciante, intermediário ou avançado: muda as repetições (ou segundos), não os exercícios. |
| Pontos | Completo vale 80 (fácil), 120 (médio) ou 160 (difícil). Parcial vale `valor × (fração feita)²`: metade dá um quarto. |
| Desistência | Parar no meio, ou sair do site e não voltar em 2 minutos, mantém os pontos do que foi feito, menos 1. |
| Tentativas | Uma por exercício por dia. |
| Acesso | Só alunos convidados pelo Eder. Login por e-mail e senha ou Google (chega com o Firebase). |

## Situação

- [x] Regras de pontos, sorteio e ranking (com testes)
- [x] Contagem pela câmera de **agachamento, flexão, polichinelo e prancha**, só com repetições corretas
- [x] Telas: entrar, desafio do dia, exercício com câmera, ranking, histórico e painel do Eder
- [x] Boneco 2D provisório demonstrando cada movimento
- [ ] Firebase: login de verdade, banco de dados compartilhado e envio de convites
- [ ] Câmera para os outros 9 exercícios
- [ ] Boneco 3D com animações prontas
- [ ] Calibração dos critérios com o Eder e alunos reais

Hoje os dados ficam só no navegador, em **modo demonstração**, com alunos e resultados de exemplo.

## Rodar no computador

Precisa do Node.js 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que aparecer (normalmente http://localhost:5173). Em modo de desenvolvimento,
a tela do exercício tem o botão "Testar sem câmera" para simular repetições.

```bash
npm test          # testes das regras e da contagem
npm run build     # gera a versão de produção em dist/
```

A câmera só funciona em `https://` ou em `localhost`.

## Organização

```
src/
  dominio/   regras do jogo: exercícios, pontos, sorteio, ranking, datas
  pose/      câmera e IA: detector MediaPipe, regras de cada exercício, contador
  dados/     repositório (hoje localStorage, depois Firebase), dados de exemplo
  telas/     páginas do site
  componentes/
```

Para ensinar um exercício novo à câmera: escreva a regra em `src/pose/regras.ts`, adicione testes em
`src/pose/contador.test.ts` e marque `iaDisponivel: true` em `src/dominio/exercicios.ts`.

Créditos e licenças de terceiros: [CREDITOS.md](CREDITOS.md).
