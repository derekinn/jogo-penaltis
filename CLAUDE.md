# Na gaveta: resumo para quem continuar

Jogo 3D de pênaltis e faltas em um único HTML, feito com Three.js e esbuild. No ar em https://golnagaveta.vercel.app. O `README.md` explica cada modo em detalhe: leia a seção do que for mexer antes de começar.

## Com quem e como falar

- Responda em português do Brasil. Todo texto do jogo também é em pt-BR.
- Quem pede joga num **iPhone 14 Pro** (393x852, tela de 120 Hz liberada no Safari), pelo site ou pelo ícone na tela inicial, quase sempre com o celular em pé. Não vê o código: explique em linguagem comum e diga o que testar.
- Seja franco sobre o que foi medido e o que é suposição. O fps de verdade só aparece no iPhone; aqui o Chromium desenha por software.

## Decisões que valem sempre

- Uso pessoal, sem fins comerciais, mas o site é aberto. Nomes, siglas, cores e desenho das camisas são reais; **escudos oficiais e marcas de patrocinador não entram**. Os escudos são desenhados no estilo do jogo (`src/escudo.js`). Exceção pedida por quem joga: o meião tem adidas, Nike e Puma, com o nome real e o símbolo bem parecido com o oficial, traçado à mão no código (`MARCA` em `src/tex.js`). Vale só para o meião.
- Meta de desempenho: no mínimo 60 fps no modo Alto e, se der, 120. **O jogo não pode ficar mais feio para isso.** Compare imagens de antes e depois.
- Amigos e conta usam apelido e senha opcional, sem e-mail. Para levar o progresso a outro aparelho, a conta é obrigatória.
- O banco só aceita níveis de 0 a 3 no desafio entre amigos. O Lendário (4) fica fora dele.
- Dentro da área é pênalti, sem barreira. Fora dela é falta.

## Trabalhar no código

```
git pull                  # pode haver mais de uma conversa mexendo no jogo
npm ci
node build.mjs            # gera na-gaveta.html, usado pelos testes
node build.mjs site       # gera dist/, igual ao que o Vercel monta
```

- `na-gaveta.html` e `dist/` são gerados e não entram no git. Não monte de novo enquanto um teste roda.
- Todo commit na `main` vai sozinho para o site em cerca de um minuto. Confira com `curl -s https://golnagaveta.vercel.app/ | cmp - dist/index.html`. Outras branches geram prévia.
- Estilo: linhas densas, comentários em português que contam o porquê.
- Símbolo novo do three precisa ser exportado em `src/three-lib.js`; sem isso ele chega como `undefined`, sem erro na montagem.
- Canvas que vira textura precisa de `willReadFrequently: true` (o `cv` de `src/tex.js` já faz). Sem isso, quando o celular derruba o 3D, o desenho some junto: bola preta, sem rede, placas nem alvos. Teste: `node test/queda.mjs desenhos`.
- Telas ficam em arquivos `*-tela.js` e entram em `UI.prototype` por `Object.assign`, no fim de `src/ui.js`. Botões chamam métodos por `data-act` e `data-v`. O motor (`src/game.js`) recebe os outros módulos do mesmo jeito.
- O endereço com `#debug` expõe `game`, `ui`, `store` e outros no console.

## Testes

- Precisam do Playwright. Cada arquivo em `test/` diz no topo como usar.
- Básicos depois de qualquer mudança: `fps`, `menus 393x852`, `tela 393x852`, `goleiro jogo`, `travessao jogo`, `jogadas jogo`, `lances jogo`, `treino campo`, `copa telas`, `video`, `embaixada pausa`, `personaliza uso`, `nan`, `avancado`, `tutorial aulas`, `nomes`, `eventos`, `album`, `voz`, `meiao`, `festa`, `impacto`, `estreia caminho`, `estreia erros`, `estreia saidas`, `passo regras`, `passo toque`, `defcam`, `goleiros`, `subir`, `estudo`, `raros`, `dois`, `colar`, `visuais`, `luxo compra`, `luxo campo`, `abraco regras`, `pausa`, `pausa 852x393`, `replay pula`, `replay inteiro`, `replay gol`.
- Rode no máximo três ao mesmo tempo. Mais que isso atrasa os quadros e gera falha falsa.
- Os `*-taxa.mjs` medem dificuldade: rode ao mexer em física, goleiro, chute ou força dos times.
- Testes com regras do banco usam um Postgres local: `test/banco-local.sh`.

## Banco

- Supabase, projeto `na-gaveta`. No código só pode aparecer a chave pública. **Chave secreta nunca vai para o código, para o git nem para a conversa.**
- Toda mudança vira um arquivo em `supabase/migrations/`. O jogo fala só com funções, nunca com as tabelas.

## Desempenho: o que já se sabe

Medido no iPhone com Ajustes > Avançado > Testar desempenho:

- O aparelho tem dois ritmos. Depois de um tempo no máximo, tudo fica cerca de 2 vezes mais lento, até o Médio. Teste curto engana.
- Antes: Alto em 34 a 40 fps. Depois de diminuir a imagem de verdade e descartar grama e torcida fora da tela: 85 a 118 na maior parte do tempo.
- A grama alta é o que mais pesa: sem as folhas, 120 cravado. Som, botões e lógica do jogo não pesam.
- Segurar em 60 fez o aparelho cair para 40, provavelmente por reduzir demais a própria velocidade. Por isso o freio de `src/ritmo.js` só entra abaixo de 72.
- Usar só um pedaço da imagem cheia não alivia o iPhone: é preciso criar uma imagem menor (`nitidez` em `src/game.js`).
- Teste longo de 30/12/2026, já com os personagens novos e a voz: 107 a 117 fps com nitidez de 75 a 87% por quase 2 minutos; depois caiu, o freio segurou em 60 (55 a 58 medidos, nitidez 65%) por uns 50 s, e voltou a 116. "Alto como no jogo": 72 a 89, média 83, a 75%. Por nitidez: cheia 87, 85% 102, 72% 111, 65% 120 cravado. A 65% já bate no teto da tela, então tirar sombra, folha, torcida ou jogadores não mostra diferença. O mesmo caso varia uns 20% com o ritmo do aparelho. **Não se sabe se a queda foi calor ou o modo jogado.**
- 30 fps cravados com a bateria amarela na foto é o Modo Pouca Energia do iPhone, não o jogo.
- A cena tem de ser desenhada num passe só (`src/saida.js`), sem trocar de alvo no meio.

## Onde paramos (28/12/2026)

- A última atualização trouxe os ajustes avançados (`src/avancado.js`), a cor da grama calculada uma vez só e a detecção da tela de 120. O resultado no iPhone chegou em 30/12/2026 e está em Desempenho.
- Outra conversa acrescentou no mesmo dia o botão Jogar com todos os modos, o tutorial, o nível Lendário, prêmios de sequência, preços menores e a recuperação da tela branca no computador (`src/queda.js`).
- Goleiros com jeito próprio (`src/jeito.js`), ranking da semana (`src/ranking.js`) e eventos por tempo limitado (`src/eventos.js`) estão no ar desde 28/12/2026, com a migração do ranking já aplicada no banco. **Falta a opinião de quem joga** sobre a dificuldade dos eventos e dos pontos fracos. O nome no ranking não passa por moderação.
- Se ainda oscilar, o próximo passo é aliviar mais a grama e, depois, a torcida no modo goleiro.
- Álbum de figurinhas com troca entre amigos, copa da turma e avisos no celular estão no ar desde 28/12/2026, com as quatro migrações de 29/12/2026 e a função `avisos` já no banco de verdade. **Falta confirmar no iPhone** que o aviso chega: aqui a Apple é simulada.
- Narração com voz (Felipe, ElevenLabs): em 30/12/2026 as 153 frases e os 6 gritos foram **regravados no tom empolgado** (`voz/lotes.md`) e o pacote de 2 MB está no ar. **Falta a opinião de quem joga**, no iPhone, com a torcida no fundo. Frase que sair feia: regrave num lote `zz-…`, que passa por cima do antigo.
- Meião com tamanho, desenho, cores e marca : no ar desde 28/12/2026. **Falta a opinião de quem joga.**
- Queda do 3D no Android (29/12/2026): bola preta, sem rede, placas nem alvos, vista na foto de um amigo e reproduzida aqui. Corrigida, com alvos de fogos, peixe e balão nos eventos. **Falta confirmar no aparelho dele.**
- Personagens mais bonitos sem pesar (30/12/2026), no estilo realista e mais liso, em seis passos. **Feitos 1** (ombro, manga, tronco e calção), **2** (cabeça maior, pescoço mais curto e grosso, punhos menos finos), **3** (rosto mais simpático), **5** (movimento mais solto) e **6** (cabelo mais leve). No ar desde 30/12/2026. O teste no iPhone não mostrou perda clara de velocidade. **Falta a opinião de quem joga.** **O 4** (sombra pintada na pele e no pano, com dobras na camisa) foi ao ar em 30/12/2026, junto com um limitador na saída do som (`src/audio.js`) para o grito do narrador não estalar. Os seis passos estão feitos. O estilo é realista: um boneco de blocos foi mostrado e recusado. Quem joga quer ver cada etapa antes da próxima. A manga que afinava com o braço erguido foi resolvida na evolução visual.
- **Evolução visual dos jogadores** (30/12/2026), pedida por quem joga com um texto longo: rosto novo (crânio, mandíbula, nariz, olhos com pálpebra, sobrancelha de fios), cabelo com fios finos e degradê sem emenda, manga costurada no ombro e a opção **Traços** (Natural, Suave, Marcado). No ar desde 30/12/2026. Quem joga achou o primeiro rosto "sigma" demais; ele virou o Marcado e o padrão ficou mais leve. As imagens de referência prometidas não chegaram. **Falta testar no iPhone.** Depois vieram **mãos, pernas e chuteiras** novas, também em 30/12/2026: no ar. **Falta a opinião de quem joga** e o teste de velocidade no iPhone.
- **Goleiro caprichado e câmera de TV no gol** (31/12/2026), pedidos por quem joga: luva nova, rosto que se mexe (boca, sobrancelha, pálpebra), reações na defesa e no gol sofrido, câmera de frente depois do lance no modo goleiro e replay em quatro planos com a rede em câmera lenta. **Falta a opinião de quem joga.**
- **Replay das defesas e comemorações refeitas** (31/12/2026), pedidos por quem joga: o replay cobre as defesas do meu goleiro. Coração, silêncio, orelha, bebê, meditação, soco e escudo foram refeitos; saíram Máscara, Dab e Arco e flecha, com as moedas devolvidas. Uma primeira leva de comemorações inventadas (chamar a torcida, dancinha, surfe) foi mostrada e **recusada: só entram as reais, de jogadores**. Entraram Biquinho (Enzo Fernández), Olha pra mim, Muque, Calma, Dedo na têmpora, Braços cruzados, Boca fechada, Câmera e Gorila. Ombro, manga e cotovelo ganharam ossos de apoio. No ar desde 31/12/2026. **Falta a opinião de quem joga** e o teste de velocidade no iPhone.
- **Três comemorações por jogo, goleiro que comemora e lance que decide** (31/12/2026), pedidos por quem joga: botões depois do gol, seis comemorações de goleiro (Kahn, Pickford, Alisson, Taffarel, Dibu e a escorregada), câmera baixa, borda escura e coração no pênalti decisivo. A luva agora fecha o punho de verdade. Quem joga achou chata a repetição de "X gols seguidos": o número ficou só no 5 e no 10, com 29 frases novas gravadas pelo Felipe (todas as 166 do jogo têm voz). No ar desde 31/12/2026. **Falta a opinião de quem joga**, o som do coração e a velocidade no iPhone.
- **Peso do chute e menu enxuto** (31/12/2026), pedidos por quem joga depois de uma opinião sincera sobre o que faltava: `src/impacto.js` (parada no contato, bola que estica, câmera que corre atrás, tranco na rede), sons novos de batida e rede, e a tela Jogar com quatro modos em destaque. Corrigido um defeito antigo: a rede "tocava" na linha do gol, antes da hora. No ar desde 31/12/2026. **Falta a opinião de quem joga**, no iPhone, sobre a parada no contato e a câmera. A ordem combinada depois disso é dois no mesmo celular; modo novo, só depois.
- **Primeiro minuto** (31/12/2026), pedido por quem joga depois de uma análise do jogo com o uso real: quem é novo já abre num pênalti, defende um e só então escolhe (`src/estreia.js`). No ar desde 31/12/2026. **Falta ver** se quem chega fica mais. Ordem combinada depois: cortar a espera entre os lances, câmera da defesa mais perto e dois no mesmo celular. Outros achados da análise: em pênalti fácil para quem já sabe, moedas sobrando, curva e forte são 70% dos chutes, Yashin no Flamengo e Neuer no Palmeiras quebram o clima, e copa da turma, trocas e avisos têm zero uso.
- **Espera entre os lances** (31/12/2026), pedida por quem joga: `src/passo.js`. Lance comum anda cerca de 40% mais depressa, e a festa inteira fica para o que merece. No ar desde 31/12/2026. **Falta a opinião de quem joga**, principalmente se o gol comum ficou seco.
- **Lista da análise** (31/12/2026): quem joga pediu para fazer todos os itens e **publicar um por vez, sem parar para perguntar**, e revisar depois. Ordem: câmera da defesa, goleiro certo em cada time, subir de nível, goleiro que aprende o seu chute, recompensa por feito, dois no mesmo celular. **Os seis estão no ar desde 31/12/2026; a próxima conversa é a revisão com quem joga.**
- **Câmera da defesa** (31/12/2026): com o celular em pé, na arquibancada atrás do gol. No ar desde 31/12/2026. **Falta a opinião de quem joga.**
- **Goleiro certo em cada time** (31/12/2026): `src/goleiros.js`, 51 times com goleiro real com rosto próprio e a mesma força de antes. No ar desde 31/12/2026. **Falta a opinião de quem joga** sobre os nomes escolhidos.
- **Convite para subir de nível** (31/12/2026): `src/subir.js`. O nível escolhido agora fica guardado. No ar desde 31/12/2026. **Falta a opinião de quem joga.**
- **Goleiro que aprende o seu chute** (31/12/2026): `src/estudo.js`. No ar desde 31/12/2026. **Falta a opinião de quem joga** sobre a dificuldade.
- **Prêmios por feito** (31/12/2026): `src/raros.js` e quatro peças novas. O jogo já tinha 27 prêmios que não se compram, então o maior ganho é o aviso "Prêmio perto" no fim do jogo. No ar desde 31/12/2026. **Falta a opinião de quem joga.**
- **Dois no mesmo celular** (31/12/2026): `src/dois.js`, o último item da lista da análise. No ar desde 31/12/2026. **Falta jogar com duas pessoas de verdade**: aqui só foi testado por programa.
- **Medalha que sumia** (31/12/2026), vista por quem joga: de longe o jogo usa um boneco leve, montado sem colar, então a medalha sumia no replay e voltava de perto. O leve agora leva todos os colares (`colar` em `src/body.js`, teste `test/colar.mjs`). O brinco ainda fica de fora do leve. No ar desde 31/12/2026. **Falta a confirmação de quem joga.**
- **Mais lances históricos** (31/12/2026), pedidos por quem joga: 12 gols (30 no total) e 12 defesas (20), com datas e placares conferidos na internet. Lance novo entra no fim de `LANCES` e de `DEFESAS`, porque o álbum guarda os primeiros pela ordem. A falta de Gerrard é a primeira defesa com barreira. Corrigido: "Ver como foi" às vezes terminava em gol. No ar desde 01/01/2027. **Falta a opinião de quem joga** sobre a escolha e a dificuldade.
- **Visuais salvos, coleção de luxo e companheiros na comemoração** (01/01/2027), pedidos por quem joga: `src/visuais-tela.js`, `src/efeitos.js` com a aba Luxo, e `src/abraco.js`. No ar desde 01/01/2027. **Falta a opinião de quem joga** e a velocidade no iPhone na hora do abraço.
- **Biquinho igual ao vídeo** (01/01/2027), pedido por quem joga com um vídeo do Enzo Fernández: a cena inteira, com o aperto de mão, o tranco e o empurrão dos companheiros, e as mãos que fecham em concha (`abEnzo` em `src/abraco.js`). Corrigido junto um remendo cinza na axila com o braço erguido. No ar desde 01/01/2027. **Falta a opinião de quem joga.**
- **Goleiro que pulava ao sair do jogo** (01/01/2027), visto por quem joga: o gesto de sair do iPhone começa na borda de baixo e valia como toque no gol. `toqueAlheio` em `src/game.js` ignora as bordas de cima e de baixo, a volta do botão de pausa e o toque dobrado em Continuar (teste `test/pausa.mjs`). No ar desde 01/01/2027. **Falta a confirmação de quem joga**, no iPhone. Oferecida e ainda não pedida: contagem de 3, 2, 1 ao voltar da pausa.
- **Economia refeita e 12 peças de luxo** (01/01/2027), pedidas por quem joga porque era fácil demais ter dinheiro: preços comuns cerca de 4 vezes maiores, cobrança e Copa pagando menos, missões do dia pagando mais. As peças continuam sem mexer no desempenho de propósito. Corrigido junto: depois do replay de uma defesa, um segundo replay podia começar e travar a cobrança seguinte. **Falta a opinião de quem joga** sobre o ritmo dos ganhos e a velocidade no iPhone com a rede de LED e a Noite de título. No ar desde 01/01/2027. Em 02/01/2027 a Noite de título ganhou fogo próprio, com colunas em ouro e na cor do time, porque quem joga achou igual às Labaredas.
- Ideias oferecidas e ainda não pedidas: vida fora do campo e seleção na carreira, cartão para compartilhar e mais clima. Não comece nenhuma sem pedido.

Mantenha esta última parte em dia ao terminar um trabalho.
