# Na gaveta

Jogo 3D de pênaltis e faltas em um único arquivo HTML.

**Jogar:** https://golnagaveta.vercel.app

## Montar

```
npm ci
node build.mjs        # gera na-gaveta.html
```

## Site

O Vercel monta o jogo a partir de `vercel.json`. Todo commit na branch `main` atualiza o site; outras branches geram um endereço de prévia.

## Progresso na nuvem

O jogo salva no aparelho (`localStorage`) e envia uma cópia ao Supabase, projeto `na-gaveta`. Cada progresso tem um código, sem conta nem e-mail. O código do jogo está em `src/nuvem.js` e o do banco em `supabase/migrations/`. A chave em `src/nuvem.js` é a pública: só alcança as funções `progresso_*`.

Só o site e o arquivo aberto direto do computador usam a nuvem. No plano gratuito, o Supabase pausa projetos com pouco uso por uma semana. Nesse caso o jogo segue salvando no aparelho, e o projeto volta pelo painel do Supabase.

## Testes

Os roteiros ficam em `test/` e precisam do Playwright. Exemplo: `node test/t2.mjs pen`.

`node test/nuvem.mjs codigo|dois|rede|apagar` testa a nuvem com um servidor de mentira; com `real` no fim, usa o Supabase e apaga o que criou.

## Aplicativo

`node build.mjs site` gera `dist/` com ícones, imagem do link e `sw.js`, que guarda o jogo para abrir sem internet. Os ícones e a imagem saem de `node arte/gera.mjs`. No iPhone, o aplicativo da tela inicial tem memória separada do Safari, então a instalação leva o código do progresso no endereço.

`node test/instala.mjs android|iphone` testa a instalação e `node test/som.mjs som|vibra|narra` testa som, vibração e narração.
