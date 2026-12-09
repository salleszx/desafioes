# DESIGN.md: Desafio ES

Guia visual do site. Quem for criar ou mudar uma tela (pessoa ou agente de IA) deve seguir este arquivo.
O estilo é inspirado na análise de design da Apple do repositório
[VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (licença MIT),
adaptado à identidade do Desafio ES: o nome, o logo e a cor laranja são nossos.

## Princípios

- **A interface some, o treino aparece.** Telas claras e arejadas, pouca coisa por tela, nada decorativo:
  sem gradientes, sem bordas nos cartões, sem sombras (exceto o leve destaque ao passar o mouse e o controle segmentado).
- **Uma única cor de ação.** O laranja do Desafio ES marca tudo o que se toca: botões principais, links, foco, item ativo do menu.
  Não existe segunda cor de marca.
- **Blocos escuros para os destaques.** O desafio do dia, a apresentação na entrada, o boneco de demonstração e a câmera
  ficam em blocos quase pretos; o resto da tela é claro. A troca de claro para escuro é o que separa as seções.
- **Títulos firmes e compactos.** Peso 600, espaçamento entre letras negativo, frases curtas em caixa normal (nada de MAIÚSCULAS).

## Cores

| Token | Valor | Uso |
|---|---|---|
| `fundo` | `#f5f5f7` | Fundo das telas |
| `superficie` | `#ffffff` | Cartões, campos, menu |
| `cinza` | `#e8e8ed` | Botão secundário, etiquetas, trilho do progresso |
| `linha` | `#d2d2d7` | Borda dos campos, divisórias |
| `escuro` | `#1d1d1f` | Blocos escuros |
| `tinta` | `#1d1d1f` | Texto principal |
| `apagado` | `#6e6e73` | Texto secundário |
| `destaque` | `#c2410c` | Cor de ação sobre fundo claro (contraste 5,2:1 com branco) |
| `destaque-escuro` | `#9a3412` | Botão de ação pressionado ou com o mouse em cima |
| `destaque-claro` | `#ff7a45` | Cor de ação sobre blocos escuros |
| `acerto` | `#188038` | Repetição certa, exercício concluído |
| `falha` | `#d70015` | Repetição que não contou, desistência, ações perigosas |
| `ouro` / `prata` / `bronze` | `#a86b00` / `#8e8e93` / `#a0522d` | Pódio do ranking |

## Tipografia

Inter (com as fontes do sistema da Apple como alternativa), corpo em 17px com altura de linha 1,47.

| Papel | Tamanho | Peso |
|---|---|---|
| Título de tela | 48–60px | 600, espaçamento −0,035em |
| Título de seção | 24–30px | 600, espaçamento −0,025em |
| Corpo | 17px | 400 |
| Legenda | 12–14px | 400–500 |
| Números grandes | 30–60px | 600, algarismos de mesma largura (`.numero`) |

## Formas e espaçamento

- **Botões:** pílula (`rounded-full`), 44px de altura mínima, 22px de margem lateral.
  `botao-principal` laranja, `botao-secundario` cinza, `botao-perigo` vermelho claro.
- **Cartões:** brancos, cantos de 18px, sem borda (`.cartao`).
- **Blocos escuros:** cantos de 28px (`.bloco-escuro`).
- **Campos:** cantos de 11px, borda `linha`, borda laranja no foco.
- **Menus:** barra de cima e de baixo translúcidas e desfocadas, com uma linha fina.
- **Escolha entre opções:** controle segmentado (fundo `cinza`, opção ativa branca com sombra leve).
- Espaçamentos em múltiplos de 4px; 20–24px entre blocos.

## Movimento

Só movimentos com propósito: o número que pula quando uma repetição conta, a entrada suave das etapas
e a troca de telas. Tudo é desligado quando o aparelho pede menos movimento.
