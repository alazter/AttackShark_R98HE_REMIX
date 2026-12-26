# Pendências

Pedidos ainda não feitos ou ainda não confirmados.

## Já testado no teclado (01/12)
- Aplicar um perfil salvo grava no teclado: lido de volta do aparelho após reabrir o app, igual ao perfil.
- Os dois perfis internos foram restaurados e conferidos iguais ao original depois dos testes.
- Preferências, atalhos e biblioteca de perfis continuam após encerrar e reabrir o app.

## A verificar (precisa de você, no teclado ou no Windows)
- [ ] Perfil escolhido e personalizações continuam depois de **desligar o computador**.
- [ ] Configurações aplicadas continuam valendo no teclado com o app fechado.
- [ ] Tecla "Mutar / ativar microfone": pressionar no teclado e confirmar que o microfone muda.
- [ ] Atalhos globais de troca de perfil e menu da bandeja no uso real.
- [ ] Login continua após desligar o computador (já confirmado ao reabrir o app).
- [ ] Atualização de firmware e serviços de música, cor da tela e informações do sistema (nunca testados).

## Fluidez, abertura e consumo (r5)
- O teclado desenhado agora guarda na página só o estado visível de cada tecla (`sx-kb.js`): de 34.466 para cerca de 8.800 elementos.
- Troca de página: a cobertura sai quando a página para de mudar (0,8 a 1,4 s; antes 1,7 a 4 s).
- Abertura: tela pronta em 19 a 30 s (antes cerca de 35 s). O que sobra é quase todo a espera de 20 s do DAC FiiO K1 (USB), que demora 10 s para dizer o nome a cada busca de aparelhos do serviço do fabricante. Só dá para resolver no Windows, com autorização do usuário.
- Efeito de música: a lista de aparelhos de áudio era consultada a cada 5 s; agora é consultada quando o Windows avisa e uma vez por minuto. O serviço de som para ao sair do efeito (lógica testada fora do teclado; **falta conferir trocando o efeito de verdade**).
- Com a janela coberta por outra durante a abertura, a página fica em pausa e só termina ao reaparecer (0,4 s). Medir a abertura sempre com a janela visível.
- Seletor de perfis no tema claro: mostrava "Perfil 2" com o título por cima, porque o código dependia de uma marca que só existe no tema escuro (corrigido).
- Não esconder os estados das teclas com `display: none` no CSS: a seleção de teclas deixa de funcionar.

## Fonte do som do efeito de música
- Em Iluminação, com "Seguir a música": "Fonte do som" e "Se ficar sem som". O auxiliar `sx-audio.exe` lê só o nível de cada saída e avisa qual seguir; troca após 3 s de silêncio (para uma saída escolhida ou "Procurar em todas") e volta assim que a primeira tocar.
- A escolha vale para todos os perfis e só roda com o efeito de música ligado. Sem escolha, o comportamento é o de antes.

## Perfis salvos: o que passou a ser guardado
- Barra de luz lateral, estabilização do RT, modo anti-acionamento acidental e troca WASD/setas. Perfis antigos só ganham esses dados quando estiverem ativos; até lá, selecioná-los não mexe nessas opções.
- [ ] Conferir no teclado a aplicação desses dados ao trocar entre dois perfis (só testado fora do teclado).

## Proteção contra restaurar de fábrica (r5)
- "Restaurar configurações de fábrica" agora pede confirmação. O botão Cancelar já vem selecionado.
- Depois de um reset (pelo app, pelas teclas do teclado ou com o app fechado), a gravação automática não copia o teclado zerado para o perfil salvo. Ela volta quando um perfil é escolhido ou salvo.
- Testado com teclado simulado; a janela foi conferida no app (Esc, Cancelar e clique fora não apagam nada). Nenhum reset real foi feito no teste.

## Cópias repetidas e reset com o app fechado (corrigido na r6)
- A r5 contava como personalização as 303 posições vazias que o teclado sempre lista. Por isso não reconhecia o teclado zerado: um reset com o app fechado ainda sobrescrevia o perfil salvo, e escolher um perfil depois do reset criava um "Backup" vazio.
- Importar um backup criava cópias ("FPS (2)") do perfil interno que não estava ativo, porque ele é lido sem a luz. Agora só entra o que ainda não existe em nenhum perfil salvo.
- Reset real feito pelo usuário em 25/12: os 7 perfis salvos ficaram idênticos. Importar grava só o perfil que estava ativo na exportação; o outro lugar do teclado continua zerado.
- Perfil por jogo: com a regra apontando para um perfil do teclado, fechar o jogo gravava o perfil anterior por cima do perfil do jogo. Agora só volta para o lugar anterior, sem gravar nada (corrigido na r6).
- [ ] O seletor da página inicial mostra o nome fixo do lugar ("FPS") mesmo com outro perfil gravado nele ("LOL").

## Ajustes que vazavam entre perfis (corrigido na r7)
- O teclado tem uma só luz, barra de luz, camada Fn e taxa de resposta para os dois lugares; o app é que troca. Ao abrir com o LoL aberto, a regra trocava de lugar antes de a leitura inicial terminar, a leitura trazia a luz do perfil anterior e a gravação automática a salvava no LOL. Agora nada é aplicado, trocado ou salvo antes do fim da leitura.
- Camada Fn e taxa de resposta agora acompanham o perfil na troca; antes, os valores de um eram salvos no outro. Só grava o que for diferente.
- Um ajuste feito logo antes de sair do app ou de trocar de perfil pelo app é salvo na hora. Pela combinação de teclas do próprio teclado, um ajuste feito nos últimos segundos antes da troca ainda pode se perder.
- Erro do driver original: ao gravar um perfil inteiro, os switches iguais aos da última gravação completa não eram enviados, mesmo que tivessem mudado depois. O app mostrava um valor e o teclado tinha outro (`apply_features.cjs`, item 8).
- Testado no teclado real, com leitura direta: tecla, switch, RT, Fn, luz, barra de luz, estabilização, anti-acionamento e taxa: salvar, trocar de perfil e reabrir. A troca WASD/setas: salvar e trocar de perfil.

- [x] Salvar também o ajuste feito nos últimos segundos antes de trocar de perfil pelas teclas do próprio teclado (r8).
- [x] Seletor da página inicial, avisos na tela e menu da bandeja mostram o nome do perfil que está no lugar; "Renomear" renomeia esse perfil e Esc cancela (r8).
- [x] O balão Salvar/Renomear do seletor abria fora da tela com a janela no tamanho padrão (r8).
- [ ] Duas trocas de perfil em poucos segundos: um ajuste feito entre elas pode se perder (de propósito: a luz do novo perfil ainda está sendo enviada).
- [ ] Conferir no teclado a troca entre perfis com mais de 8 teclas diferentes na camada Fn (grava o perfil inteiro de uma vez).

## Propostas a decidir
- [ ] Efeitos controlados pelo software: o teclado aceita ao vivo 16 alturas de coluna (é assim que "Seguir a música" funciona), então medidores, ondas e reação à digitação por coluna cabem em menos de 1% do PC. Cor livre por tecla ao vivo não: a camada personalizada é gravada na memória permanente do teclado e não serve para animação.

## Limitações conhecidas
- O preview de iluminação é uma simulação; o desenho de cada efeito pode diferir do teclado.
- Cores personalizadas tecla a tecla não são guardadas nos perfis salvos.
- Perfis salvos, atalhos e aviso na tela exigem o app aberto ou na bandeja.
- A barra de espaço tem 5 LEDs, mas a camada personalizada do teclado guarda só 1 para ela (126 LEDs no total). Foi testado no hardware: os slots vazios da matriz não acendem nada e dois slots a mais são descartados pelo firmware. Os efeitos prontos usam os 5 LEDs porque rodam dentro do firmware; no Editar iluminação só dá para pintar 1.
- O switch "Ice Shark Branco" e o Outemu são gravados no teclado com o mesmo código; depois de "Ler configuração do dispositivo" a tecla volta a aparecer como Ice Shark se a escolha local tiver sido perdida.
