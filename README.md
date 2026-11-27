# Choné

App de brincar e aprender para a Bárbara (3 anos), feita como PWA para instalar no iPhone pelo Safari.

## O que tem (fase 0)

- O Choné, um personagem que fala em português de Portugal (voz sintetizada pelo próprio iPhone).
- Cozinha (números): contar morangos, reconhecer quantidades, mais e menos.
- Atelier (cores e formas): nomear formas, nomear cores, encaixar formas.
- Níveis que se ajustam: sobe com 4 acertos em 5 em 2 dias diferentes; desce com 3 erros seguidos.
- Ajuda em escada: repete a instrução, depois destaca a resposta, depois mostra como se faz.
- Sessões de 5 atividades, autocolante no fim e uma sugestão para brincar fora do ecrã.
- Limite diário (20 min por defeito) e hora máxima, com aviso 2 minutos antes.
- Cockpit dos pais: manter premida a roda dentada 3 segundos e resolver uma conta.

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
