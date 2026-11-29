# Choné

App de brincar e aprender para a Bárbara (3 anos), feita como PWA para instalar no iPhone pelo Safari.

## O que tem (versão 2)

- O Choné, que fala em português de Portugal (voz sintetizada pelo próprio iPhone).
- 6 divisões e 22 jogos, cada um com 5 níveis:
  - Cozinha (números): contar, ver quantidades, mais e menos, algarismos, quantidade e algarismo.
  - Atelier (cores e formas): formas, cores, cor e forma juntas, encaixar, sombras.
  - Jardim (lógica): padrões, qual é diferente, grande e pequeno, jogo da memória.
  - Biblioteca (linguagem): vocabulário, letras, rimas, histórias com pergunta.
  - Quarto (emoções e rotinas): emoções e situações, ordenar acontecimentos.
  - Música: sons dos animais, repetir melodias.
- Brincadeira livre: xilofone e desenho. Álbum de autocolantes ganhos no fim de cada sessão.
- Níveis adaptativos: sobe depois de 3 acertos seguidos à primeira; desce depois de 3 seguidos com ajuda.
- Ajuda em escada: repete a instrução, depois destaca a resposta, depois mostra como se faz.
- Sem limite de tempo nem hora limite por defeito; ambos podem ser ligados no cockpit.
- Cockpit dos pais (manter premida a roda dentada 3 segundos e resolver uma conta): tempo de uso, competências por divisão e nível, insights, dificuldade global, voz, exportação.

Os dados ficam só no aparelho (localStorage). Sem contas, sem analytics, sem publicidade.

## Instalar no iPhone

1. Abrir o endereço do GitHub Pages no Safari.
2. Partilhar > Adicionar ao ecrã principal.
3. Abrir pelo ícone do Choné. Tocar na mão para começar (o iOS só deixa falar depois de um toque).
4. Recomendado: ativar o Acesso Guiado (Definições > Acessibilidade > Acesso Guiado) e premir 3 vezes o botão lateral dentro da app.

## Desenvolver

Não há passo de build. Basta servir a pasta:

```
python3 -m http.server 8000
```
