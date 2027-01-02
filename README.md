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

O jogo salva no aparelho (`localStorage`) e envia uma cópia ao Supabase, projeto `na-gaveta`. O código do jogo está em `src/nuvem.js` e o do banco em `supabase/migrations/`. A chave em `src/nuvem.js` é a pública: só alcança as funções abertas do banco (`progresso_*`, `conta_*`, `amizade_*`, `conversa_*`, `desafio_*`, `turma_*`, `ranking_*`, `album_*`, `copa_*` e as três dos avisos), nunca as tabelas.

Para abrir o progresso em outro aparelho é preciso criar uma conta em Ajustes, com apelido e senha, sem e-mail. O banco guarda a senha com bcrypt, e cada aparelho que entra ganha uma chave própria. Trocar a senha tira os outros aparelhos da conta. Não há recuperação de senha esquecida: só dá para trocar num aparelho que ainda está na conta. Depois de 10 senhas erradas, a conta fica 15 minutos sem aceitar tentativas. O código interno do progresso não aparece mais no jogo; quem anotou um antes das contas ainda entra por "Tenho um código antigo". As telas estão em `src/conta-tela.js`.

Só o site e o arquivo aberto direto do computador usam a nuvem. No plano gratuito, o Supabase pausa projetos com pouco uso por uma semana. Nesse caso o jogo segue salvando no aparelho, e o projeto volta pelo painel do Supabase.

## Testes

Os roteiros ficam em `test/` e precisam do Playwright. Exemplo: `node test/t2.mjs pen`.

`node test/nomes.mjs` confere se duas telas não têm uma função com o mesmo nome. Rode ao criar uma tela.

`node test/nuvem.mjs codigo|dois|rede|ruim|apagar` testa a nuvem com um servidor de mentira; com `real` no fim, usa o Supabase e apaga o que criou.

## O primeiro minuto (estreia)

Quem abre o jogo pela primeira vez já cai num pênalti (`src/estreia.js`): uma frase, a mão mostrando o gesto e mais nada. Errou, a frase diz o que mudar; errou duas vezes, o goleiro sai. Fez o gol, defende um chute, e só então escolhe entre jogar uma disputa (no Fácil), seguir o tutorial da aula de curva ou ver o menu. "Já sei jogar" e "Já tenho conta" ficam embaixo desde o primeiro instante.

- O motivo: em 31/12/2026, 6 dos 9 progressos salvos tinham parado no primeiro dia, com 3 a 6 chutes, e ninguém tinha terminado o tutorial.
- Não aparece para quem já tem progresso, para quem chegou por link de desafio ou de progresso, nem no ícone do iPhone antes da pergunta "Já jogava no Safari?".
- Por baixo são as duas primeiras aulas do tutorial, com `est` na sessão. `#debug&novo` no endereço abre a estreia com o console à mão.
- `node test/estreia.mjs caminho|erros|saidas|app [393x852]` testa com gestos de verdade.

## Câmera da defesa

Com o celular em pé, a câmera fica na arquibancada atrás do gol (`defCam` em `src/game.js`), mais longe e com zoom: o batedor aparece perto do dobro do tamanho e dá para ler a corrida dele. Na falta de lado ela vai para o lado oposto (`defLado`). `vistaDoFundo`, em `src/world.js`, diz até onde recuar em cada estádio sem torcedor na frente. As bandeiras não ficam nesse trecho e o bandeirão some quando a câmera está do lado dele. Deitado, nada mudou. Teste: `node test/defcam.mjs`.

Nem todo toque é para o goleiro. O gesto de sair do iPhone começa na borda de baixo, a Central de Controle na de cima, e o dedo às vezes erra a pausa por pouco. `toqueAlheio` (`src/game.js`) ignora essas faixas e os 250 ms depois de Continuar, e um toque que o aparelho toma para ele devolve a aposta anterior. Teste: `node test/pausa.mjs`.

## O goleiro de cada time

`src/goleiros.js` dá nome, rosto e uniforme ao goleiro de cada time: Marcos no Palmeiras, Rogério Ceni no São Paulo, Dibu na Argentina. O jeito de jogar e a força continuam vindo de um dos seis goleiros do jogo (o `k` do time em `clubes.js`), então a dificuldade não muda e o caderno segue valendo; ele diz quem mais joga daquele jeito. Vale em disputa, copa, temporada, carreira e cobrança livre contra um time. Desafio, dia, série e o botão do caderno (`puro`) usam o goleiro do jogo. Teste: `node test/goleiros.mjs`, e `folha` para ver todos os rostos.

## Convite para subir de nível

`src/subir.js`: duas vitórias seguidas no Fácil, ou três nos outros níveis, trazem no resultado um botão para subir, com quanto a vitória passa a pagar. Três derrotas seguidas oferecem descer. Nada muda sozinho, e quem recusa só ouve de novo depois de mais três. O nível escolhido agora fica guardado (`niv` no progresso); antes voltava para Normal a cada abertura. Só vale na disputa comum. Teste: `node test/subir.mjs`.

## O goleiro aprende o seu chute

`src/estudo.js`: três chutes iguais no mesmo canto, entre os últimos quatro do jogo, e o goleiro passa a esperar aquele chute. Aparece "Ele espera: forte à direita". Repetir fica mais difícil e marcar de outro jeito dá o bônus "Enganou o goleiro" (60 pontos antes do multiplicador do nível). No Fácil ele não aprende; do Difícil para cima já entra sabendo o seu costume, pelo histórico. Vale em disputa, copa, temporada, carreira e série de faltas. O efeito no goleiro está em `kick` (`src/keeper.js`).

Medido em `node test/estudo-taxa.mjs 900`, pessoa comum, pênalti colocado:

| Nível | Sem aprender | Repetindo | Trocando de canto |
|---|---|---|---|
| Normal | 78% | 68% | 82% |
| Difícil | 66% | 44% | 70% |
| Profissional | 60% | 37% | 65% |
| Lendário | 51% | 34% | 57% |

O forte quase não muda no Normal (89% repetindo) e cai para 50% no Profissional. Teste na tela: `node test/estudo.mjs`.

## Prêmios por feito e o aviso de prêmio perto

Quatro peças novas que não se compram: chuteira Elite (10 vitórias no Profissional ou Lendário), luva Rede limpa (5 disputas sem sofrer gol), bola Poliglota (10 gols com cada um dos 6 chutes) e rastro Miragem (enganar 15 vezes o goleiro que esperava outro chute). As contas `duras`, `limpas` e `engana` começam do zero. No fim do jogo, `raroFim` (`src/raros.js`) mostra a peça que andou naquela partida e já passou da metade; se nada andou, não aparece. Testes: `node test/raros.mjs` e `node test/premios.mjs`.

## Dois no mesmo celular

`src/dois.js`, em Jogar > Mais modos. Um bate e o chute fica guardado, sem mostrar nada; passa o aparelho, e o outro defende aquele mesmo chute. Quem defendeu bate em seguida, então o celular troca de mão uma vez por cobrança. Cinco para cada lado e morte súbita; na revanche, começa o outro.

- O primeiro joga com o craque e o time da pessoa. O segundo escolhe nome e time, e o rosto sai do nome.
- A sessão (`kind: 'dois'`) é sempre vista por quem está com o aparelho. `dsTroca` vira os dois lados, e por isso placar, narração e lance decisivo servem sem mudança. O placar da tela fica fixo: o primeiro jogador à esquerda.
- Não conta em números, experiência, missões nem atributos. Conta só para o pacotinho do álbum.
- A ajuda na defesa fica entre a do Difícil e a do Profissional (`nivDef` 2,5). Pela simulação de `aovivo-taxa.mjs`, entre duas pessoas comuns entram de 37% (nível 2) a 52% (nível 3) dos chutes.

Teste: `node test/dois.mjs [LxA]`.

## Visuais salvos

Aba Visuais do Vestiário (`src/visuais-tela.js`): quatro vagas com a combinação completa do batedor, trocadas com um toque. Ficam em `store.s.looks` e viajam com o progresso. `recorte()` em `src/store.js` diz o que entra: tudo o que se vê no jogador. Nome, pé, goleiro, bola, rede e estádio ficam de fora. Ao vestir, peça que a pessoa não tem volta para a padrão. A foto é de corpo inteiro, tirada por `src/mini.js`. Trocar, apagar e vestir podem ser desfeitos enquanto a aba está aberta.

Teste: `node test/visuais.mjs [LxA]`.

## Coleção de luxo

Para quem já tem quase tudo. Vinte e uma peças de 12 a 150 mil moedas, 937 mil no total, marcadas com `luxo: true` em `src/data.js` e juntas na aba Luxo: festas do gol, redes, gramado, coroa, corrente, relógio, brinco, bolas, rastros, chuteiras e luvas. Nenhuma muda o chute nem a defesa: o ranking e os desafios entre amigos continuam justos.

- **Rede** (`setRede` em `src/world.js`): a malha é a mesma, só muda a cor de cada ponto. As de cor têm fio mais grosso, porque de longe o fio comum some na torcida.
- **Festa do gol** (`src/efeitos.js`): chuva de ouro, sinalizadores e show de fogos usam as partículas que já existiam. O teto subiu de 520 para 760 pontos. O que sai é contado pelo tempo, e a cobrança seguinte começa limpa.
- **Rede de LED** (`acendeRede`): a cor de cada ponto é refeita 20 vezes por segundo, só com essa rede em uso.
- **Fogo** (Labaredas e Noite de título): partícula com `cobre` tapa o que está atrás. As outras só somam luz, e fogo somado a uma placa branca some.
- **Noite de título** tem fogo só dela (`coluna`): colunas mais altas que o travessão, ouro e a cor do time, em onda do meio para os lados.
- **Gramado Raios de sol**: desenho 5 em `PITCH`, igual no chão e nas folhas.
- No Vestiário, rede, festa e rastro aparecem com uma bola indo para o gol (`mostraFesta`), antes de comprar.

Teste: `node test/luxo.mjs compra` e `node test/luxo.mjs campo`.

## Companheiros na comemoração

No gol que já tinha a festa inteira (`pGrande`: o primeiro da partida, golaço, o que decide, comemoração escolhida) e na vitória, companheiros vêm correndo de trás e abraçam quem marcou (`src/abraco.js`). São três no Alto e dois nos outros níveis ou com a nitidez baixa. São montados um por vez enquanto a pessoa mira, para não travar na hora do gol.

`abracaEm` descobre sozinho quando cada comemoração deixa abraçar: em pé, parado e sem girar. Peixinho, joelhos, flexão, meditação, aviãozinho e passinho nunca deixam, e aí a turma festeja em volta. **Biquinho** (Enzo Fernández) é a exceção: foi refeito a partir do vídeo do próprio gol, mandado por quem joga, e é uma cena de 7,5 s (`abEnzo`). Ele vem sorrindo entre dois companheiros, aperta a mão de um (`APERTO`), leva o tranco dele, é empurrado pelas costas pelo outro, leva as mãos à cabeça de perfil, vira para a câmera fazendo bico, põe as mãos ao lado do rosto e as fecha em concha três vezes, volta com elas de olhos fechados, joga os braços para o alto e termina no bico. O relógio da comemoração (`MOODS.biquinho`) tem o zero na hora em que os braços sobem; com a turma, `ENTRA` o faz começar 1,8 s antes. No gol comum e no Vestiário ele aparece sozinho, sem o empurrão.

Não aparecem em gol comum, disputa ao vivo, jogadas de falta, dois no mesmo celular, tutorial nem replay.

Peso, no Alto: 364 mil triângulos na cena do abraço, contra 268 mil sem a turma e 244 mil na mira. Falta medir no iPhone.

Teste: `node test/abraco.mjs regras`; fotos com `node test/abraco.mjs fotos <prefixo> <comemorações> <segundos> [LxA]`.

## O passo entre os lances

Quanto se espera depois que o lance acabou (`src/passo.js`). Lance comum anda depressa; a festa inteira fica para o primeiro gol da partida, golaço, bola na gaveta, defesaça, virada, lance que decide e comemoração escolhida nos botões.

| Desfecho comum | Antes | Agora |
|---|---|---|
| Gol | 3,75 s | 2,15 s |
| Para fora | 2,5 s | 1,45 s |
| Goleiro pegou | 2,5 s | 1,65 s |
| Sofri o gol | 3 s | 1,65 s |
| Defendi | 3 s | 1,95 s |

- Numa partida inteira, a espera por lance caiu de 3,7 para 2,5 s, já contando a troca de cena e os lances com festa. Medido pelo relógio do jogo, aqui, e não no iPhone.
- Um toque com o lance resolvido pula direto (`pPula`). O aviso "Toque para seguir" aparece até quatro vezes. O toque colado na defesa não pula.
- Os adversários também partem mais cedo para a bola, menos no lance que decide.
- A frase da vez seguinte espera a do lance anterior acabar (`voz.resta`); sem isso o passo novo cortaria o narrador.
- Ao vivo, lances históricos e estreia ficam com o tempo antigo.
- `node test/passo.mjs regras|toque` testa.

## Menu, tela Jogar e tutorial

O menu tem o botão Jogar, que abre a tela com todos os modos (`src/jogar-tela.js`). Quatro ficam em destaque: Pênaltis, Faltas, Goleiro e Modo carreira, com o recorde ou o que está em andamento. O resto são atalhos curtos em "Mais modos", que só ganham uma segunda linha quando há algo da pessoa para mostrar. Copa ou liga em andamento sobe para o destaque. O evento aparece uma vez só, na faixa. Antes eram dezesseis cartões iguais: modo novo entra em "Mais modos", não no destaque.

O tutorial (`src/tutorial.js`) tem seis aulas em `AULAS`: chutar, defender, falta com curva, goleiro, travessão e cabeceio. Cada uma é uma sessão comum do jogo com `aula` preenchido, e `after()` devolve a vez para `aulaPassa` em vez de fechar o placar. Três erros oferecem seguir em frente. A pergunta "Primeira vez no jogo?" só aparece para quem não tem progresso e abriu o jogo sem link de desafio. O tutorial pode ser refeito em Jogar e em Ajustes, mas as moedas saem uma vez só. Com `#debug` a pergunta não aparece; com `#debug&novo`, sim.

`node test/tutorial.mjs aulas|real|menu [390x780]` testa; `real` joga as seis aulas com gestos de verdade.

## Goleiros com jeito próprio

Cada um dos seis goleiros tem um hábito que aparece no corpo antes do chute e um ponto fraco que vem com ele (`jeito` em `src/data.js`, textos e regra em `src/jeito.js`, movimento em `src/keeper.js`, procurando por `jt`).

| Goleiro | Hábito | Ponto fraco |
| --- | --- | --- |
| Taffarel | espera até o fim, braços baixos | forte no canto |
| Casillas | quica e pula antes | bola no meio; na falta, o canto sem barreira |
| Dida | braços abertos no alto | rasteira |
| Buffon | vai para o canto do seu último chute | trocar de canto |
| Neuer | sai da linha | por cima |
| Lev Yashin | oferece um canto, e pula nele | o canto em que ele está |

- O hábito é anunciado uma vez por jogo. Defesa dá uma dica. Dois gols no ponto fraco anotam no caderno (Jogar > Goleiros), pagam 100 moedas e o placar passa a lembrar.
- O jeito não entra no desafio entre amigos, ao vivo, nos lances históricos, nas jogadas ensaiadas e no tutorial (`comJeito`). O goleiro de quem joga também não tem.
- Nos níveis altos o hábito manda menos, para o Lendário continuar o mais difícil.
- `node test/jeitos.mjs` confere tudo na tela. `node test/jeitos-taxa.mjs` mede quanto entra em cada ponto fraco, ao lado do mesmo goleiro sem jeito.

## Dificuldade

Os cinco níveis do goleiro estão em `LEVELS` e a ajuda para defender em `DEFEND` (`src/keeper.js`). O Lendário lê o chute em vez de adivinhar, por isso quase não erra o canto. Os desafios entre amigos usam só os quatro primeiros (`LEVELS_AMIGO`), porque o banco recusa nível acima de 3.

`node test/nivel-taxa.mjs` mostra quanto entra e quanto se defende em cada nível.

## Economia

Refeita em 01/01/2027, porque era fácil demais juntar dinheiro: só os prêmios de uma vez (conquistas, desafios, álbum, eventos) somam mais de 65 mil moedas e pagavam a loja comum inteira, que custava 60 mil. Agora ela custa 239 mil (a peça do meio sai por 800), a coleção de luxo 937 mil e os goleiros de 2 a 25 mil. Os prêmios de uma vez ficaram como estavam, as missões do dia pagam metade a mais, e saíram os exageros: cobrança (`MOEDA` em `src/store.js`) e título da Copa (`TACA`). Quem já tinha peças e moedas não perdeu nada. Preço de peça aposentada (`APOSENTADAS`) é o que foi pago na época: não mexa.

Todo modo paga perto de 70 a 140 moedas por minuto, sem contar missões, conquistas, pontos fracos e níveis. No começo esses prêmios dobram ou triplicam o ganho, então a primeira compra sai logo. `node test/economia.mjs [segundos] [modo ou loja]` mede isso com um jogador que erra como gente. Rode ao mexer em preço, prêmio ou pontuação.

## Personalização

O vestiário tem doze abas. As opções ficam em `SHOP` (`src/data.js`), e o que o jogador veste, em `equip` (`src/store.js`).

Cada aba tem um quadro em `QUADRO` (`src/game.js`): a altura que precisa caber, o centro e a distância da câmera. `livre()` mede o pedaço da tela que o painel não cobre, e a peça escolhida aparece inteira ali. Na aba Em campo, `mostraAcao` repete a postura, a corrida ou a comemoração, com a câmera andando junto. O botão no canto tira o painel da frente.

- **Comemorações:** a lista fica em `SHOP.celeb` (`src/data.js`; `de` é o jogador que deixou famosa, e aparece no botão), o movimento em `MOODS` (`src/human.js`) e o rosto em `ROSTO`. O gesto que encosta a mão no corpo usa `.after`: `toHead` e `toPeito` levam o punho a um ponto exato e `dedos` fecha a mão, então cabeça e mão nunca se desencontram. Tirar uma da loja: apague da lista e ponha o preço em `APOSENTADAS`; `aposenta` (`src/store.js`) devolve as moedas uma vez só. `node test/festa.mjs` confere todas, para destro e canhoto, e a devolução. O quinto número de `cara` é o bico (`uB`, em `patchRosto`).
- **Ombro, manga e cotovelo:** três ossos de apoio por braço (`armo`, `armm`, `forec`), calculados em `auxilia()` logo antes do desenho. Nenhuma pose mexe neles. Sem eles o ombro some com o braço erguido e o cotovelo dobrado vira um bico. `ombreia()` reparte a camisa e a manga com a mesma conta, senão a costura abre.
- **Rosto e corpo:** `src/body.js` esculpe tudo a partir de tabelas: `CRANIO` (medidas da cabeça por altura), `FACES`, `TRACOS`, `NOSES`, `LIPS`, `BROWS` e `BUILDS` (porte). `facePt` é a única fonte da forma da cabeça: cabelo, chapéu, óculos, máscara, barba e pintura saem dela. **Traços** (Vestiário > Rosto) diz quanto o rosto é marcado: Natural é o padrão, Suave é mais jovem e Marcado tem maxilar e bochecha de escultura. As pálpebras (`pele`) seguem a curva `amendoa`, e a sobrancelha é de fios. A manga (`CAVA` e `mangaForma`) nasce costurada na cava: o começo é preso ao peito e solta aos poucos, e o ombro sobe com o braço erguido (`Human.ombro`). A altura é a escala do boneco, não o comprimento dos ossos. As medidas da camisa ficam em `CAMISA`, e a corrente e a medalha deitam nela: mexeu numa, a outra acompanha. A barra da camisa precisa ser mais larga que o topo do calção (`shR`), senão ele fura o pano. O leve sorriso é `sorri` e vale para a forma e para a cor da boca: mexeu num, mexeu no outro.
- **Mãos, pernas e chuteira:** tudo em `bodyGeo` (`src/body.js`). `solda` some com a linha onde um dedo entra na palma: a raiz pega a luz e a cor da palma, sem malha a mais. A panturrilha é `batataDe` e vale para a pele, o meião e a película do desenho dele. Com meião curto ou médio, a pele tem de acabar logo abaixo da boca e ser mais fina que o pano, senão fura. O cabedal é a tabela `couro` com o relevo `couroDef`, e língua, cadarço e faixa saem de `noCouro`: mudou a forma, eles acompanham. A boca da chuteira usa os mesmos pesos de osso do meião, para ele não furar quando o pé dobra.
- **Luva:** também em `bodyGeo`, no bloco `kit.gloves`. A palma de látex é uma casca com a mesma forma da luva, que salta de um lado e some do outro (`casca`): a borda nítida sai do encontro das duas. Os dedos usam os ossos da mão, mas dobram em outro eixo e mais embaixo (`luva` em `Human.set`).
- **Expressão:** `h.cara([boca, sorriso, sobrancelha, sobrancelhas para cima])` em `src/human.js`, ou `cara` dentro de uma pose. Quem mexe o rosto é a placa de vídeo (`patchRosto` em `src/body.js`), sem malha a mais; com tudo em zero, a conta é pulada. As reações do goleiro são humores em `MOODS` (`vibra`, `ruge`, `calmo`, `provoca`, `chao`, `triste`, `cintura`, `bronca`), escolhidos por `reage` em `src/game.js` e pelo `mood` e `perde` de cada jeito.
- **Cabelo:** os cortes novos estão em `CORTES` (`src/cabelo.js`), junto com a pintura (`TINTAS`: pontas, luzes, mechas…), os enfeites de dreads e tranças e os desenhos raspados. `src/rosto.js` faz os riscos da sobrancelha, a pintura do rosto e os chapéus. Para pesar menos, o lado do fio virado para a cabeça não é desenhado (`raso` em `Strands.add`), nem a camada que fica dentro da pele (`sculpt`). Os dois entram na conta da luz, senão o fio parece chato. A aspereza do vértice (`aR`) acima de 2 marca cabelo: `patchChar` risca fios finos ao longo da mecha, sem malha a mais, e eles somem de longe para não cintilar. A camada de degradê (`rente`) entra na pele onde as duas têm a mesma cor, para não aparecer emenda. Um corte com mechas soltas no ar, vistas pelos dois lados, não deve usar `raso: 0`.
- **Sombra pintada:** `loft` (`src/body.js`) escurece onde o relevo afunda e clareia onde salta, pela tabela `PINTA`: entrou músculo ou dobra nova no relevo, a sombra acompanha sozinha. As dobras da camisa são desenhadas uma vez (`pregas`, em `src/tex.js`) e carimbadas em toda camisa, por cima do número; as da manga e do calção são por ponto (`vinco`). O volume do rosto está no começo de `headGeo`. Nada disso acrescenta triângulo nem custo por quadro.
- **Movimento** (`src/human.js`): `track` passa pelas poses sem parar em cada uma, `peso` faz o corpo trocar de perna quando está parado e `chute` atrasa os braços em 0,04 s. O pé encosta na bola por cálculo próprio (`ik`), então mudar a pose não muda o contato nem o tempo do chute.
- **Miniaturas:** `src/mini.js` desenha a cabeça do jogador com cada opção num canto da tela, uma a cada três quadros, só das que estão à vista.
- **Uniforme:** gola, manga e cor da manga. Toda lista de cores termina com a paleta livre do aparelho (`paletas()` em `src/ui.js`).
- **Escudo do clube:** desenhado em `src/escudo.js`. Aparece na camisa, no placar e, quando o clube tem nome, numa placa do estádio (`World.placa`).
- **Meião:** tamanho (`meiaH`: baixo, médio ou alto), desenho (`meia`), marca (`marca`: adidas, Nike ou Puma) e três cores (`meiaA`, `meiaB` e `marcaC`; vazias, seguem o time). Vale com o time próprio e com clube real; nos lances históricos fica o uniforme da época. Desenho e marca vão numa película sobre a perna (`meiaGeo` em `src/body.js`, `meiaTex` em `src/tex.js`), que só existe quando há algum dos dois. O nome da marca é o real, e o símbolo, a pedido, é bem parecido com o oficial, traçado à mão em `MARCA` (`src/tex.js`). Quem usava o antigo item Meião baixo continua com ele (`antigo` em `src/store.js`). Teste: `node test/meiao.mjs [WxH]`.
- **Tatuagens:** a arte está em `TAT` (`src/tex.js`) e vai numa película sobre o braço (`tatGeo`).
- **Acessórios somados:** `extra`, `acc`, `ear`, `enf` e `perna` aceitam vários itens num texto só, como `wrist+captain` (`SOMA`, `alterna` e `confere` em `src/data.js`). Itens com o mesmo `lugar` não cabem juntos. Cada braço tem a sua tatuagem: `tat` é o direito e `tatE`, o esquerdo.
- **Em campo:** postura e corrida (`STANCE` e `CORRE` em `src/human.js`) só mudam a animação. O tempo até a bola e a física do chute são os mesmos.

Campo novo em `equip` precisa de valor padrão em `fresh()` e, se não for item de `SHOP` nem cor, de uma regra em `limpo()`, que confere o que vem da nuvem. Teste: `node test/personaliza.mjs telas|uso|juntos|placar|corrida|tudo [WxH]`.

A pessoa leva três comemorações para o jogo (`celeb`, `celeb2` e `celeb3`; `store.festas()` evita repetição). A primeira sai sozinha e, depois do gol, três botões (`#festas`) trocam na hora, só naquele gol. Na disputa ao vivo os botões não aparecem: o adversário vê sempre a primeira.

O goleiro também comemora (`SHOP.defesa`, aba Goleiro): o que foi escolhido sai quando ele espalma, e "Do jeito dele" varia sozinho. Se agarrar firme, fica com a bola na mão, menos no lance que decide. `node test/festa.mjs` cobre as comemorações, as vagas, os botões e o lance que decide.

## Times reais e temporada

- `src/clubes.js` guarda os clubes e as seleções (nome, sigla, cores, desenho da camisa, força, goleiro e estádio), separados em Série A, Seleções e Mundial (`GRUPOS`). Os números 2 e 3 em `DIVS` eram as Séries B e C e só dão nome ao histórico antigo. Os escudos são desenhados no estilo do jogo: nada de escudo oficial nem de marca de patrocinador, porque o site é aberto.
- `equip.clube` diz por qual clube a pessoa joga; vazio é o time montado no vestiário, que não se perde. Todo lugar que mostra o time passa por `meuTime()`.
- `src/temporada.js` tem as regras: 10 times, 9 rodadas (pênaltis e faltas alternados). Da Série A sobem dois para o Mundial, de onde caem dois; a Copa das Seleções é à parte. Vitória vale 3 pontos; na morte súbita, 2 e 1. Os outros jogos saem da semente da temporada, então a tabela é refeita sem guardar resultado por resultado. A partida é salva a cada cobrança.
- Goleiros homenageiam Taffarel, Casillas, Dida, Buffon, Neuer e Yashin (o mais difícil). Os ids antigos (`tiao`, `aurea`…) ficaram para não perder progresso salvo.
- Estádios: Maracanã, Vila Belmiro, La Bombonera, Santiago Bernabéu, Camp Nou, Wembley e o Campão do Morro. A torcida e o bandeirão usam as cores do mandante.

### Calibração

`node test/temporada-taxa.mjs` joga temporadas e Copas inteiras com três pessoas de mentira (começando, comum e craque) e mostra vitórias, títulos e acessos. Rode ao mexer na força dos times. A força de cada divisão fica em `DIVS` (`src/clubes.js`).

## Copa do Mundo

`src/copa.js` tem as regras: 24 seleções em seis grupos, passam os dois primeiros e os quatro melhores terceiros, e daí são quatro jogos de mata-mata até a taça. Os outros jogos saem da semente da Copa. `src/copa-tela.js` desenha os grupos e o chaveamento, e `src/festa.js` faz a festa de campeão, com taça e papel picado.

Testes: `node test/copa-regras.mjs` e `node test/copa.mjs telas|fases|jogo|festa [390x780] [seleção]`.

## Lances especiais

`src/lances.js` tem os 30 lances. O campo `ref` guarda o chute original (tipo, mira, força, efeito e ponto de contato), e a nota compara o chute da pessoa com ele: 1 estrela é gol, 2 é gol perto do lugar original, 3 é o mesmo lugar pelo mesmo caminho. As posições da bola e da barreira são aproximadas. `v` e `efe` mudam a velocidade e o efeito só naquele lance: a falta do Roberto Carlos abre mais de 3 metros antes de voltar.

O ponto de contato vale em todo chute (`LADO` e `buildShot` em `src/shots.js`): na direita a bola abre e volta para a esquerda, na esquerda o contrário, em cima vai mais rápida e baixa, embaixo mais lenta e alta. A mira compensa, então ele muda o caminho e o tempo, não o destino.

São 30 gols e 20 defesas (`src/defesas.js`). **Lance novo entra sempre no fim da lista**: o álbum guarda os 18 primeiros gols e as 8 primeiras defesas pela ordem, e os prêmios (`src/data.js`) pedem 18 e 8, quaisquer que sejam, para ninguém perder o que já ganhou. Na tela, os que chegaram depois aparecem primeiro, em "Novos". Uma defesa com `n` é falta com barreira (Ceni contra Gerrard). Em "Ver como foi", o goleiro espera a bola chegar e nunca a deixa escapar. Fato que as fontes não confirmam não entra no texto, e o goleiro sem nome certo fica como "Goleiro do ...".

`src/craques.js` tem o visual de quem bateu e de quem estava no gol (pele, cabelo, barba, rosto, porte, chuteira). Vale só durante o lance; o visual da pessoa volta ao sair.

Testes: `node test/lances-taxa.mjs` confere que os 30 chutes originais valem três estrelas e simula três pessoas, e que o ponto de contato muda todos os tipos de chute; `node test/lances.mjs telas|mira|rostos|jogo|gesto [390x780] [ids]` testa no navegador (`rostos` fotografa os craques de frente e de costas).

## Evolução do batedor e do goleiro

`src/evolucao.js` tem os seis atributos de cada um (60 a 99), o preço dos pontos e o que cada valor muda na física. No 60 nada muda; no 80 e no 90 entra o estilo do atributo. A experiência sai das estatísticas (`store.s.st`), e o progresso guarda só quantos pontos foram para cada atributo (`store.s.evo`). O que veio da nuvem só vale se os pontos pagam.

Os atributos não valem no que vai para o ranking, entre amigos nem nos lances especiais (`IGUAIS`). As contas recebem os seis números como argumento: o modo carreira usa as mesmas com o jogador dele.

Testes: `node test/evolucao.mjs regras|telas|jogo [390x780]`. `ATR=80 node test/temporada-taxa.mjs` mede vitórias e títulos com todos os atributos em 80: rode ao mexer nos efeitos.

## Modo carreira

`src/carreira.js` tem as regras e `src/carreira-tela.js`, as telas. A pessoa cria um atacante ou um goleiro de 17 anos, com atributos próprios (separados da evolução), e joga até os 40.

- Temporada: nove rodadas de liga, três jogos de copa (Copa do Brasil, Libertadores ou Champions), Mundial de Clubes e, no fim do ano, o torneio da seleção (`VAGAS`). Um treino por semana, metas do técnico, entrevistas, prêmios, investimentos e propostas.
- Partida: `roteiro` sorteia os 90 minutos com a semente da temporada. O relógio corre sozinho e para nos lances da pessoa: pênalti, falta, cara a cara e chute de fora (`cena`). Com a bola rolando há 7 ou 8 segundos (`PRESSA`) e dá para tocar para um companheiro (`passe`).
- Confiança do técnico abaixo de `TITULAR` deixa o atacante no banco. `exige` e `exigeSel` dizem o geral que cada clube e cada seleção cobram.
- O progresso fica em `store.s.carr` (uns 3 KB no fim da carreira). A partida é salva a cada lance (`jogo.r`) e o resto sai da semente. `limpa` confere tudo o que vem do aparelho ou da nuvem.
- Repetir: a partida sem vitória pode ser refeita na tela do resultado (`carreira.repete`, com outro roteiro e sem pagar as moedas duas vezes), e o treino abaixo de A pode ser refeito até o jogo, valendo a melhor nota.

Testes: `node test/carreira.mjs telas|vida|jogo|treino|fim|repete [390x780] [b|g]` no navegador. `node test/carreira-taxa.mjs vida [carreiras] [b|g]` simula carreiras inteiras e `lances` mede a dificuldade de cada tipo de lance: rode ao mexer nos números.

## Uniforme reserva

`src/reserva.js` mede a distância entre as cores de duas camisas (em Lab, pesando quanto cada cor aparece no desenho). Abaixo de 30 elas se confundem e um dos times troca. Na temporada, fora de casa, troca o clube real da pessoa; nos outros casos troca o adversário. O uniforme montado no vestiário nunca muda. `RES` guarda as segundas camisas conhecidas; quem não está lá usa uma feita com as próprias cores. `node test/reserva.mjs` confere todos os pares e `node test/clubes.mjs saida 1 res` faz a folha com as segundas camisas.

## Missões da semana

Tocar numa missão abre o modo em que ela conta (`src/atalhos.js`); a explicação de cada uma está em `COMO`, em `src/data.js`. Missão nova precisa entrar nos dois. Conquistas e prêmios levam o mesmo botão, pelo campo `vai` em `src/data.js`.

Três missões por semana, uma de cada grupo (bater, defender, disputar), sorteadas pela segunda-feira e iguais para todo mundo. As três prontas liberam um item que não se compra (`DA_SEMANA` em `src/data.js`); quem já tem todos recebe 1.500 moedas. Se a semana virar com o prêmio esperando, ele é entregue sozinho.

## Narração e torcida

`disputa()` em `src/narra.js` diz o que a cobrança mudou (virada, empate, fim, defesa que salva) e escolhe a frase, o título e o grito. Os gritos ficam em `src/audio.js`: `gaveta`, `ole` (cavadinha), `virada`, `decide` e `paredao`. Cada time tem sempre o mesmo canto. Fora de casa a torcida vaia o seu gol e comemora o deles. `node test/semana.mjs telas|regras|fala|som|traje` cobre as três partes.

Numa sequência, o número (`X gols seguidos!`, `X defesas seguidas!`) só é dito no quinto e no décimo acerto. No resto, do terceiro em diante, metade das vezes a frase fala do embalo (`embalo`, `embaloD`, `embaloT`) e metade do lance. `diz()` sorteia só entre as frases que estão há mais tempo sem sair, então nenhuma vem duas vezes seguidas.

Lance que decide (`pressao` em `momento()`): pênalti que pode acabar a disputa, última cobrança que vale o desafio, fim de jogo na carreira. A torcida se cala, o coração bate (`sfx.coracao`, com uma parte aguda o bastante para o alto-falante do celular), a borda da tela escurece (`#aperta`) e, no pênalti, a câmera chega mais perto do chão. A imagem pulsa de leve com o coração, menos com o dedo na bola e com movimento reduzido no aparelho. A última vida dos modos longos não conta: ali só os tambores se calam.

## Defesa de bola rasteira

- `src/voo.js` escolhe o jeito de cada defesa (braço esticado, mão trocada, no chão, tapinha por cima, duas mãos). É só a pose: o alcance continua sendo o de `src/keeper.js`. `node test/voos.mjs saida` monta uma tira de quadros.
- `rente(y)` em `src/keeper.js` diz o quanto a bola vem no chão. Só para o goleiro controlado pela pessoa (`manual`), ela faz o salto descer mais, sair mais rápido e escapar menos das mãos.
- `Game.miraDef()` corrige o toque: com a câmera atrás do gol, a bola que vem longe aparece acima do ponto em que vai chegar. Tocar nela, ou no caminho até o aro, vale como tocar no aro.
- Medidas: `node test/rasteiras.mjs` (chance por altura e distância), `node test/toque-baixo.mjs` (com o dedo) e `node test/goleiro-taxa.mjs` (partidas inteiras).

Testes: `node test/temporada.mjs telas|regras|jogo|falta|fimfalta`, `node test/clubes.mjs <saída> 0|1|4|gol` (folha de uniformes), `node test/estadios.mjs`, `node test/moods.mjs` (comemorações) e `node test/menus.mjs 320x568`.

## Desafio do dia

Cinco cobranças que saem da data (`src/dia.js`), iguais para todo mundo e com uma tentativa só. Cada dia da semana tem um tema, e o dia vira à meia-noite de Brasília. Não usa o banco: o histórico e a sequência ficam no progresso do jogador. Mudar o sorteio ou os temas muda o desafio do dia atual. O link `/#dia` abre a tela.

A sequência de dias dá prêmio em 3, 7, 14 e 30 dias, e depois a cada 30 (`MARCOS`, em `src/dia.js`). A bola Em chamas (7 dias) e a chuteira Pé quente (30) não se compram e saem pela melhor sequência, então ninguém as perde se falhar um dia.

`node test/dia.mjs regras|jogo|telas` testa; `telas` aceita o tamanho, como `390x780`.

## Desafio do travessão

Sem goleiro e sem barreira: só conta a bola que bate no travessão. A mira sobe e desce sozinha, e o balanço e a distância crescem a cada acerto. São três vidas, e cinco acertos seguidos devolvem uma. Não mexe nas estatísticas de gol: o recorde fica em `store.s.trave`. As regras estão em `src/travessao.js` e as telas em `src/travessao-tela.js`. O mesmo modo existe no desafio entre amigos (`modo = 'trave'`), com cinco lugares sorteados pela semente.

`node test/travessao.mjs jogo|erros|telas [390x780]` testa. `node test/travessao-taxa.mjs` simula séries inteiras e mostra a dificuldade: rode ao mexer no balanço.

## Jogadas de falta

Ficam em Faltas, na aba Jogadas: três vidas, e cada gol leva a uma jogada mais difícil. **Rolar** passa a bola para um companheiro, que chuta com o arrasto de sempre enquanto um marcador corre até a bola. **Cruzar** manda a bola na área: um toque no gol, quando o aro fecha, dá a cabeçada naquele canto.

- `src/jogadas.js`: regras (fases, voo do cruzamento, tempo do toque, goleiro, pontos). O recorde fica em `store.s.jog`.
- `src/jogadas-jogo.js`: andamento, câmeras e toques. Durante a jogada, `game.me` é quem finaliza e `game.eu` é quem cobrou a falta.
- `src/jogadas-tela.js`: telas. A cabeçada está em `Kicker.cabeceia`, em `src/human.js`.

`node test/jogadas.mjs jogo|replay|telas [390x780]` testa. `node test/jogadas-taxa.mjs 200` simula a dificuldade: rode ao mexer no goleiro, no `SHOTS.cabeca` ou nas fases.

## Modo goleiro

Só defender, com três vidas. Cada defesa endurece a próxima cobrança: o tempo de reação, o alcance e o aro de aviso saem de `dureza(n)` em `src/goleiro.js`, e a partir da quinta entram faltas com barreira. A cada dez vem um craque, e cinco defesas seguidas devolvem uma vida. As telas estão em `src/goleiro-tela.js` e o recorde fica em `store.s.gol`.

`node test/goleiro.mjs jogo|pen|telas [390x780]` testa (`pen` confere a defesa na disputa de pênaltis). `node test/goleiro-taxa.mjs 100` simula partidas de gente rápida, comum e lenta: rode ao mexer na dificuldade.

## Desafios e Sobrevivência

São 48 desafios em três capítulos. Os 18 da Base estão em `src/data.js`; os 30 dos capítulos Profissional e Lenda, em `src/desafios.js`, onde também estão explicadas as regras que uma cobrança aceita (relógio, alvo que anda, lugar por acerto, goleiro que melhora, vento sorteado, mira que balança, sem linha, chutes sem repetir, travessão). Completar um capítulo libera um item da loja que não se compra: itens com `premio` no lugar de `price`, entregues por `store.premios()`.

Sobrevivência (`src/sobrevive.js`) sorteia uma tarefa por rodada, cada vez mais difícil. São três vidas, um chefe a cada cinco rodadas e uma vantagem para escolher depois dele. O recorde fica em `store.s.sobre`. As telas dos dois estão em `src/desafios-tela.js`.

`node test/desafios-tela.mjs regras|sobre|telas [390x780]` testa. `node test/desafios.mjs taxa 18 28 20` põe um robô com erro de mira de gente para jogar os desafios 19 a 28 vinte vezes cada e mostra quanto ele ganha; `node test/desafios.mjs sobre 6` mostra até que rodada ele chega. Rode ao mexer na dificuldade.

## Desafio entre amigos

Quem desafia bate cinco cobranças e manda um link (`/#d=CÓDIGO`). Quem abre bate as mesmas, contra o mesmo goleiro; vale a primeira tentativa de cada aparelho, e o empate em gols é decidido nos pontos. O jogo está em `src/amigo.js`, as telas em `src/amigo-tela.js` e o banco em `supabase/migrations/`. O banco guarda só apelido, cor da camisa e resultado, por 60 dias. O resultado é calculado no aparelho, então dá para fraudar: serve para brincar entre amigos, não para prêmio.

`node test/amigo.mjs ciclo|depois|rede|link|falta|trave` testa com um servidor de mentira (com `real` no fim, usa o Supabase e apaga o que criou). `node test/desafio-banco.mjs` testa as regras direto no banco.

O link leva também a aparência do craque de quem desafiou (`src/visual.js`): ele aparece no convite, defende o gol e dá o uniforme da barreira. O banco só aceita um objeto pequeno e sem nada aninhado, e o jogo confere campo a campo ao receber.

## Amigos

Com um apelido (a senha é opcional aqui) dá para buscar, pedir amizade, comparar recordes, ver o craque do amigo e mandar um desafio direto, sem link. O convite é `/#a=APELIDO`. Quem é bloqueado não fica sabendo. O limite é de 100 amigos e 50 pedidos esperando resposta. As regras do cliente estão em `src/gente.js`, as telas em `src/gente-tela.js`. Os amigos ficam presos à conta; as turmas, ao aparelho.

O jogo dá um sinal ao banco a cada 25 segundos (`amizade_pulso`) e recebe quem está online, quem está jogando e quantas mensagens esperam; sem sinal por 75 segundos, a pessoa aparece offline. A conversa (`src/conversa-tela.js`) é só entre dois amigos: pergunta por mensagens novas a cada 3 segundos com a tela aberta, aceita até 200 letras por mensagem e 20 mensagens por minuto, e guarda as últimas 300 por até 60 dias. Desfazer a amizade ou bloquear apaga a conversa. Não há aviso com o jogo fechado.

`node test/conta-banco.mjs` e `node test/conversa-banco.mjs` testam as regras no Supabase e apagam o que criaram. Para testar sem tocar nele, `bash test/banco-local.sh PASTA` sobe um Postgres descartável com todas as migrações (e `bash test/banco-local.sh PASTA desliga` encerra); com `PG=PASTA` na frente, os mesmos testes usam esse banco, e `PG=PASTA node test/gente.mjs conta|escolhe|troca|solto|amigos|desafio|volta|link|telas|online|conversa|papo [390x780]` joga pelo navegador.

## Disputa ao vivo

Dois amigos na mesma disputa de pênaltis: um bate e o outro defende na hora. O convite passa pelo banco (`vivo_chama`, `vivo_fecha`; um por pessoa, vence em 45 segundos) e a partida corre pelo Realtime do Supabase, num canal com nome sorteado. `src/aovivo.js` é a rede, `src/aovivo-jogo.js` o andamento em campo e `src/aovivo-tela.js` as telas.

- Quem defende manda na cobrança: recebe o chute, simula com o motor de sempre e devolve a cena quadro a quadro. Quem bateu assiste a essa cena, e os dois veem o mesmo lance.
- Os aparelhos trocam o placar a cada segundo e meio. Se uma mensagem se perde, quem ficou para trás adota o placar do outro depois de quatro segundos.
- Trinta segundos sem sinal: quem ficou vence. Se a queda foi na própria conexão, a disputa não conta. São 20 segundos para bater, e atributos e goleiro escolhido não valem.

`PG=PASTA node test/aovivo.mjs convite|cena|jogo|perdas|queda|some|tempo [390x780]` joga com dois aparelhos, um Realtime de mentira e o Postgres local; `test/vivo-banco.mjs` testa as regras do convite e `test/aovivo-taxa.mjs` o equilíbrio.

## Ranking da turma

Uma turma junta até 50 aparelhos por link (`/#t=CÓDIGO`) ou código digitado; cada aparelho entra em até três. A tabela mostra o desafio do dia, a soma da semana (de segunda a domingo) e os recordes de travessão, sobrevivência, goleiro, jogadas de falta e embaixadinhas. Para somar um recorde, acrescente a chave em `RECS` (`src/turma.js`), uma coluna em `private.jogador` e um parâmetro opcional em `turma_sobe`. As regras do cliente estão em `src/turma.js`, as telas em `src/turma-tela.js`. Cada atualização manda os últimos oito dias, então resultado feito sem internet sobe na vez seguinte. Como no desafio entre amigos, o resultado é calculado no aparelho.

`node test/turma.mjs ciclo|depois|fim|telas [390x780]` testa com um servidor de mentira (com `real` no fim, usa o Supabase e apaga o que criou; se for interrompido, sobra uma turma de teste no banco). `node test/turma-banco.mjs` testa as regras direto no banco.

## Ranking da semana

Soma os pontos do desafio do dia, de segunda a domingo (Brasília), contra todo mundo que joga. Quatro divisões: Bronze, Prata, Ouro e Craque. O cliente é `src/ranking.js`, as telas `src/ranking-tela.js` e as regras estão no banco, em `supabase/migrations/20261228130000_ranking_da_semana.sql`.

- Só entra quem pede. Os outros veem o nome digitado, a cor da camisa e os pontos. Sair apaga tudo. **O nome não passa por moderação.**
- Sobe o terço de cima, se jogou pelo menos 3 dias. Cai o terço de baixo. Quem não joga na semana fica onde está.
- Não há tarefa agendada: o primeiro pedido da semana nova fecha a anterior.
- Prêmio de segunda: 150, 250, 400 ou 700 moedas pela divisão, vezes 3, 2 e 1,5 para os três primeiros. Quem chega ao Craque ganha a bola Realeza.
- Os pontos vêm do aparelho, como no ranking da turma; o banco limita o valor pelo número de gols e só aceita dias da semana corrente. Dificulta, mas não impede, quem quiser trapacear.
- Sem a migração no banco, o jogo funciona e a tela avisa que não deu para falar com o ranking.

`node test/ranking-banco.mjs` testa as regras e `node test/ranking.mjs [LxA]` as telas, os dois com `PG=pasta` do `test/banco-local.sh`.

## Eventos por tempo limitado

Saem da data, voltam todo ano e não usam internet (`src/eventos.js`, tela em `src/eventos-tela.js`). Cada um tem três fases em ordem, regra própria e uma peça que só se ganha enquanto ele dura.

| Evento | Quando | Regra | Peça |
| --- | --- | --- | --- |
| Virada na gaveta | 26/12 a 06/01 | relógio, sete ondas e fogos no alto do gol | rastro Fogos de artifício |
| Carnaval | sexta antes do Carnaval, por 11 dias | a barreira samba e para no chute (`samba`) | bola Confete |
| Semana do clássico | 09 a 18/04 e 03 a 12/09 | contra o rival do seu time; errou, zera | chuteira Dérbi |
| Arraiá | 12 a 30/06 | pescaria, fogueira e balão | bola Retalhos |
| Final de campeonato | 26/11 a 08/12 | a mira balança | luva Finalíssima |

As fases usam o motor dos desafios, com `ch.ev`, e ficam em `store.s.evs`, sem contar nas estrelas dos Desafios. Quem começou antes da meia-noite do último dia termina valendo. Evento novo: uma entrada em `EVENTOS`, a peça em `SHOP` e em `PREMIOS` e a linha em `test/premios.mjs`.

`node test/eventos.mjs [LxA]` confere calendário e telas. `node test/desafios.mjs eventos [id] [partidas]` mede a dificuldade com o robô.

## Álbum de figurinhas

Cem figurinhas em oito páginas (`src/album.js`, telas em `src/album-tela.js`, fotos geradas por `node arte/album.mjs`). Os pacotinhos têm três figurinhas e só se ganham jogando: um na primeira partida do dia, um a cada três partidas, um no desafio do dia, um por fase nova vencida, os da copa da turma e dois de boas-vindas. **Não se vendem**, nem por moedas. Cada página completa dá moedas e, em algumas, uma peça. Repetidas servem para pegar uma que falta ou para trocar.

A simulação com 4 partidas por dia completa o álbum em cerca de 18 dias; com 2, em 34 a 38; com 10, em 11 ou 12.

**Troca com amigos** (`src/trocas.js`): cada conta manda um espelho do álbum, um algarismo por figurinha, e o amigo escolhe entre as repetidas. A proposta vale 7 dias e cancela se a amizade acabar. O álbum que vale é o do progresso: a troca feita chega e é aplicada uma vez só. As regras estão em `supabase/migrations/20261229120000_troca_de_figurinhas.sql`.

`node test/album.mjs [LxA]` testa as telas e a economia.

## Copa da turma

Mata-mata entre até 16 pessoas da mesma turma. O cliente é `src/copa-turma.js`, as telas `src/copa-turma-tela.js` e as regras estão em `supabase/migrations/20261229130000_copa_da_turma.sql`.

- Uma pessoa abre, os outros entram até o fim do dia seguinte e o banco sorteia. Quem abriu pode sortear antes.
- Cada fase são cinco cobranças, iguais para os dois lados, e uma tentativa só. Vai até o fim do dia seguinte ou até os dois baterem.
- Passa quem fizer mais gols; depois valem os pontos e, por fim, quem bateu primeiro. O resultado do outro só aparece quando o jogo fecha.
- O campeão leva 250 moedas por fase e até três pacotinhos; o vice, 100 por fase e um pacotinho; os outros, 60 moedas.
- A copa anda quando alguém abre a turma e, com os avisos no ar, também sozinha, a cada dez minutos (`private.copas_andam`).

`node test/copa-turma-banco.mjs` testa as regras da copa e das trocas; `node test/copa-turma.mjs [LxA]`, as telas. Os dois usam `PG=pasta`.

## Avisos no celular

Web Push, sem biblioteca. No iPhone só funciona com o jogo na tela inicial. O jogo convida uma vez quem já tem amigos ou turma, e o resto fica em Ajustes.

1. `src/avisos.js` pede a permissão e manda o endereço do aparelho ao banco. A cada abertura manda também uma agenda com até oito lembretes: sequência que acaba hoje, evento começando ou acabando, ranking que fecha no domingo.
2. Gatilhos no banco (`supabase/migrations/20261229140000_avisos_no_celular.sql`) põem na fila o que os outros fizeram: pedido de amizade, desafio, resposta, mensagem, troca, alguém passou você no desafio do dia e a copa da turma.
3. A cada minuto o banco olha a fila. Se houver algo, chama a função `supabase/functions/avisos`, que cifra (`push.js`, RFC 8291 e 8292) e entrega à Apple, ao Google ou à Mozilla.
4. `src/sw.js` mostra o aviso e, no toque, abre a tela certa (`#av=destino`).

Nada sai entre 22h e 9h. São no máximo oito por dia, uma mensagem por hora de cada amigo, e nada para quem está com o jogo aberto. O convite da disputa ao vivo não vira aviso, porque dura só 45 segundos.

**Chaves.** O par que assina os avisos nasce dentro da função, na primeira chamada, e fica só no banco (`private.segredo`), junto com a senha com que o banco chama a função. Ninguém precisa copiar nada. Trocar o par obriga todos a ligar os avisos de novo.

**Pôr no ar:** aplicar a migração das tabelas, publicar a função `avisos` com `verify_jwt` desligado (ela confere a senha sozinha), aplicar `20261229150000_liga_o_envio.sql` e esperar um minuto. `select public.avisos_chave()` deve devolver uma chave.

`node test/avisos-banco.mjs` confere a cifra com o exemplo do padrão e as regras da fila; `node test/avisos.mjs [LxA]`, as telas e o aviso chegando, com `dist/` montado. Os dois usam `PG=pasta`. A entrega pela Apple só dá para ver no aparelho.

## Narração com voz

O narrador fala as mesmas frases da narração em texto, com a voz Felipe Leão, do ElevenLabs. As gravações ficam em `voz/` e `node voz/monta.mjs` (precisa do ffmpeg) corta, iguala o volume e junta tudo em `public/voz.bin`, dizendo o que falta gravar. O texto exato de cada lote está em `voz/lotes.md`; uma frase regravada num lote `zz-…` passa por cima da antiga.

- O pacote só é baixado na primeira partida com a voz ligada, e fica guardado no aparelho separado do jogo: uma atualização não baixa as falas de novo.
- Gols, defesas e títulos têm grito. Nem todo gol grita, para não cansar, e o mesmo grito não sai duas vezes seguidas. A frase espera o grito acabar; se passar da hora, não sai.
- Enquanto ele fala, a torcida e a música baixam (`locutor` em `src/audio.js`).
- O narrador não fala nome de time: a frase com nome tem uma irmã sem nome, que é a falada (`vozDe` em `src/narra.js`). Frase sem gravação aparece só no texto.
- Ajustes > Som liga, desliga e muda o volume do narrador.
- O plano gratuito do ElevenLabs só permite uso sem fins comerciais e exige crédito, que fica em Ajustes > Som. Não tire a linha.
- Teste: `node test/voz.mjs`, depois de `node build.mjs site`.

## Embaixadinhas

Tocar no jogador do menu abre o jogo de embaixadinhas: um toque na tela é um toque do pé na bola. O tempo da bola e a folga do toque estão em `src/emba.js` (a folga e o tempo da bola diminuem, a altura varia mais, toque torto sai baixo e o aro some até o toque 25), as telas em `src/emba-tela.js`. O recorde fica em `store.s.emba`. `node test/embaixada.mjs jogo|pausa|telas [390x780]` testa, junto com os ajustes abertos na pausa; `node test/embaixada-taxa.mjs 200` simula jogadores e mostra a dificuldade.

## O peso do chute

`src/impacto.js` cuida do instante do chute. Nada ali muda trajetória, goleiro ou dificuldade, só o jeito de mostrar.

- **Contato:** o jogo para por 2 a 7 centésimos, conforme a força. A bola achata no pé e estica no voo (`impBola`), sai grama e poeira rente ao chão, e a torcida prende o ar até a bola chegar (`sfx.sobe`). No lance que decide ela fica muda.
- **Voo:** a câmera corre atrás da bola e o batedor sai da frente do gol.
- **Rede:** o gol vale na linha, mas a câmera lenta, o cartaz, a vibração e o tranco esperam a bola tocar na rede (`impGol`, `naRede`, `impRede`). Se ela não chegar em 0,32 s, saem do mesmo jeito. A malha recebe uma onda em volta da pancada (`golpeRede` em `src/world.js`).
- **Sons:** batida, rede e trave têm corpo entre 200 e 500 Hz, que é o que o alto-falante do celular toca.
- Na disputa ao vivo o tempo não para, porque os dois aparelhos andam juntos. Com movimento reduzido no aparelho, a câmera só acompanha.

Até 31/12/2026 a física dava "bateu na rede" na própria linha do gol, e o som saía antes da hora. `node test/impacto.mjs` cobre isso, o ritmo e a bola.

## Replay com câmera de TV

A defesa do meu goleiro também passa: em "Só os melhores" só as difíceis (`defesaca()`: canto, chute forte ou voo longo, perto de metade delas) e em "Sempre" todas. São três ângulos, frente, linha do gol e atrás da rede, e a reação no fim, perto de 7 segundos; um toque pula. Gol sofrido nunca repete. Teste: `node test/video.mjs defesa`.

O replay de gol tem quatro planos (`planos` em `src/game.js`): a batida, a bola viajando, a volta no tempo para ver a rede bem devagar por outro ângulo e o goleiro reagindo. Dura uns 8 segundos, e um toque pula. Os ângulos da rede (`tomada`) se revezam: atrás dela, de cima, no canto de dentro e na linha do gol. A rede anda na mesma lentidão da bola, e `world.paraRede()` a deixa em repouso quando o tempo volta. Chute para fora segue com o replay simples. O vídeo compartilhado leva os três primeiros planos.

Terminado o replay da defesa, `after()` espera a troca de cena (`ui.busy`) e `setup()` joga fora o replay antigo. Sem isso começava um segundo, que entrava na cobrança seguinte e podia travar o jogo. Teste: `node test/replay.mjs pula|inteiro|gol`.

## Compartilhar o replay

O botão aparece durante o replay e nas telas de fim, com o melhor gol da partida (`ses.golaco`). O replay passa de novo enquanto `src/video.js` copia cada quadro para uma tela de 720x1280 (ou 1280x720), escreve a legenda e junta o som do jogo; o arquivo sai em MP4 quando o navegador sabe gravar, senão em WebM, e onde não há gravação de vídeo vira uma foto. Nada sobe para servidor. As telas estão em `src/video-tela.js`. `node test/video.mjs replay|botao|fim|foto [390x780]` testa e deixa o arquivo em `shots/`.

Gravando, o jogo inteiro anda a 30 quadros por segundo em passos iguais (`Gravador.passo`), e cada quadro desenhado entra uma vez no vídeo. `node test/video.mjs ritmo` confere o ritmo.

## Desempenho

- A torcida tem três moldes, conforme a distância (`person` em `src/world.js`). Eram a maior parte dos triângulos da cena.
- `adapt` (`src/ritmo.js`) baixa a nitidez em passos pequenos quando o jogo perde velocidade e devolve quando sobra folga. A meta é 120 quadros por segundo em tela rápida e 60 nas outras. Se o aparelho está preso em 30 (pouca energia), a nitidez volta e não muda mais.
- Ajustes > Avançado (`src/avancado.js`) muda grama, torcida, sombras, nitidez, bordas e brilho por cima do modo escolhido. Lá também fica o teste de desempenho (`src/medir.js`).
- `resize` só troca o tamanho dos alvos; montar os passes de novo recompila os shaders e trava um quadro. `aquece` compila o que está escondido antes de o jogo começar.
- `node test/fps.mjs` confere o peso por quadro e simula aparelhos folgados, no limite, quentes e em pouca energia. Quadros por segundo de verdade só medindo no celular.

- `src/queda.js` cuida de quando a placa de vídeo derruba o 3D (tela branca e fotos pretas no vestiário): avisa, refaz tudo num gráfico mais leve quando ela volta e, se não voltar em cinco segundos, oferece abrir no Leve. A queda fica anotada no aparelho por 30 dias e limita o Automático, que também olha o nome da placa. `node test/queda.mjs volta|jogo|fim|placas` provoca a queda e confere.

## Aplicativo

`node build.mjs site` gera `dist/` com ícones, imagem do link e `sw.js`, que guarda o jogo para abrir sem internet. Os ícones e a imagem saem de `node arte/gera.mjs`. No iPhone, o aplicativo da tela inicial tem memória separada do Safari, então a instalação leva a chave do progresso no endereço.

No iOS 26, o aplicativo nasce mais baixo que a tela e o sistema embaça a barra de status e uns 40 px abaixo dela. `src/tela.js` devolve a altura e desce o placar; `node test/tela.mjs 393x793|393x852|852x393` confere, e `IPHONE=1` liga as margens do iPhone em qualquer outro roteiro.

`node test/instala.mjs android|iphone` testa a instalação e `node test/som.mjs som|vibra|narra` testa som, vibração e narração.

## Treino e regra da área

O treino é de pênalti (sempre com goleiro) ou de falta (com ou sem goleiro), os dois com ou sem alvos. Dentro da área não existe falta: `regraArea`, em `src/physics.js`, leva a bola para a marca e tira a barreira, e `foraDaArea` recua os pontos sorteados nos outros modos. Testes: `node test/treino.mjs editor|campo|regra [390x780]`.
