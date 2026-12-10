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

## Fluidez da navegação (r4)
- A r4 corrigiu as duas maiores causas de lentidão (programa de jogos iniciado a cada 5 s e a lista de perfis varrendo a página inteira) e a busca do assistente de IA, que agora só roda nas últimas páginas.
- **Se o usuário reclamar de falta de fluidez:** abordar a otimização maior do teclado. O desenho do teclado tem cerca de 27.700 elementos SVG (8 versões do teclado, em 3 camadas) e custa de 2 a 2,6 s por troca de página no teclado e no Fn. A ideia é o app construir só as versões de que precisa na hora, no trecho do fabricante que monta o teclado (`hydrateKeyboard`).
- Não esconder essas versões com `display: none`: foi testado e a seleção de teclas deixa de funcionar.
- Depois de mexer nisso, testar seleção de teclas, passar o mouse, teclas modificadas e o card do knob.

## Limitações conhecidas
- O preview de iluminação é uma simulação; o desenho de cada efeito pode diferir do teclado.
- Cores personalizadas tecla a tecla não são guardadas nos perfis salvos.
- Perfis salvos, atalhos e aviso na tela exigem o app aberto ou na bandeja.
- A barra de espaço tem 5 LEDs, mas a camada personalizada do teclado guarda só 1 para ela (126 LEDs no total). Foi testado no hardware: os slots vazios da matriz não acendem nada e dois slots a mais são descartados pelo firmware. Os efeitos prontos usam os 5 LEDs porque rodam dentro do firmware; no Editar iluminação só dá para pintar 1.
- O switch "Ice Shark Branco" e o Outemu são gravados no teclado com o mesmo código; depois de "Ler configuração do dispositivo" a tecla volta a aparecer como Ice Shark se a escolha local tiver sido perdida.
