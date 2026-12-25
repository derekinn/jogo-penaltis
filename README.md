# Na gaveta

Jogo 3D de pênaltis e faltas em um único arquivo HTML, sem servidor.

**Jogar:** https://na-gaveta-nine.vercel.app

## Montar

```
npm ci
node build.mjs        # gera na-gaveta.html
```

## Site

O Vercel monta o jogo a partir de `vercel.json`. Todo commit na branch `main` atualiza o site; outras branches geram um endereço de prévia.

## Testes

Os roteiros ficam em `test/` e precisam do Playwright. Exemplo: `node test/t2.mjs pen`.
