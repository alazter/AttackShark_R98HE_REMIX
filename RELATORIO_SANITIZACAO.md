# Attack Shark Driver v4 3.2.20 (R98 HE) — relatório de sanitização

**Original:** `Attack Shark_v4_setup_3.2.20_WIN20260616.exe`
**SHA-256:** `b2550631ba456c2f5fb50390dd811f87c62990ef6d2506097516c8d0a17a450b`
**Assinatura:** Authenticode EV válida (Certum) de 深圳市容圆科技有限公司 (Shenzhen Rongyuan Technology).
**Hybrid Analysis:** 100/100 só por heurística, com 0 detecções de antivírus.

Objetivo: remover os riscos reais **sem tirar funções do driver**. Os arquivos alterados estão listados com hash em `MANIFESTO_ARQUIVOS.md`. O patch pode ser reproduzido com `tools/sanitize.cjs`.

## O que é o software

É um app Electron 22.3.27 (Chromium 108) com o frontend em JavaScript aberto. Em `resources/app/iot_manager` ficam os serviços auxiliares, todos ouvindo só em `127.0.0.1`:

| Auxiliar | Porta | Função |
|---|---|---|
| `iot_manager_rs.exe` | 6015 | coordena os serviços e liga/desliga cada um |
| `common_hid_rs.exe` | 3838 | comunicação HID com o teclado |
| `rhythm_service.exe` | 3839 | iluminação no ritmo da música |
| `screen_capture_service.exe` | 3840 | iluminação com a cor da tela |
| `keyboard_monitor_service.exe` | 3834 | monitor de teclas (hook de teclado) |
| `system_info_hid_rs.exe` | 3850 | CPU/GPU/disco na tela do teclado (pede administrador). **Removido** (item 15) |

## Alterações

| # | Problema | Onde | O que foi feito | Funcionalidade |
|---|---|---|---|---|
| 1 | **Autoatualização sem verificação.** `upgradeSoftware` baixava um ZIP de `api2.rongyuan.tech:3816`, apagava e sobrescrevia `dist/`, `dist-electron/` e `package.json`, e gravava um `iot_driver.exe` baixado. Não havia assinatura nem hash. O código novo rodaria com acesso total ao Node. | `index.ddfd561c.js` | A função agora retorna `false` logo no início. Por isso as rotinas que gravam no disco (`d` e `m`) nunca são chamadas. | Só o botão "atualizar driver" deixa de funcionar e mostra uma mensagem de falha. A **atualização de firmware** do teclado (`downloadAllDevUpgradeFile`) **continua igual**. |
| 2 | Propaganda do **LeiGod**, com download direto de `LeiGodSetup_ry.exe` | `index.ddfd561c.js` | O link foi esvaziado, e o banner e o modal passaram a renderizar `null`. | Não tem relação com o teclado. |
| 3 | `netstat -ano` a cada poucos segundos para ver se um serviço estava ativo | `index.ddfd561c.js` (`isProcessRunning`) | Trocado por uma conexão TCP nativa do Node em `127.0.0.1:porta`, sem abrir processo. | Mantida. |
| 4 | `powershell -ExecutionPolicy Bypass` + `netstat` + `taskkill /PID` para matar **qualquer** processo que ocupasse uma porta | `index.ddfd561c.js` (`killProcessOnPortUsingCommandLine`) | Agora só encerra o auxiliar do próprio driver dono daquela porta, pelo nome do executável, chamando `taskkill.exe` direto, sem shell e sem PowerShell. Processos de outros programas nunca são tocados. | Mantida. Ficou mais segura. |
| 5 | `powershell -ExecutionPolicy Bypass (Get-Item).VersionInfo` para ler a versão dos auxiliares | `index.ddfd561c.js` (`getExeVersion`) | A versão agora é lida direto do recurso VS_VERSIONINFO do arquivo. O resultado é igual ao do PowerShell nos 7 executáveis. | Mantida. |
| 6 | `powershell get-date` para acertar o relógio da tela OLED | `a1f7c446.js`, `ed45e9cc.js` | Usa o `Date` do sistema, que já era o caminho alternativo do próprio código. | Mantida. |
| 7 | **Driver de kernel WinRing0** (CVE-2020-14979) e inpout, embutidos no LibreHardwareMonitor 0.9.4 e carregados por `system_info_hid_rs.exe` com administrador | `iot_manager/` | `LibreHardwareMonitorLib` trocada pela **0.9.6** oficial (SHA-256 do zip verificado), que usa o driver assinado **PawnIO** e não tem WinRing0. Junto foram as dependências dela: HidSharp 2.6.4, System.Memory, System.Buffers, System.Numerics.Vectors, System.Runtime.CompilerServices.Unsafe, DiskInfoToolkit, RAMSPDToolkit-NDD e BlackSharp.Core. | Mantida, com uma condição (ver abaixo). A API usada pelo fabricante e os números de sensor/hardware que o app lê não mudaram. |
| 8 | Janelas com acesso ao Node podiam navegar para sites | `main.js` | Navegação e `window.open` liberados só para arquivos locais. Links `http(s)` abrem no navegador do sistema. `<webview>` bloqueado. | Os links para VC++ Redistributable, site, downloads etc. continuam funcionando, só que no navegador. |
| 9 | `elevate.exe` (auxiliar do electron-builder para instalação por máquina) | `resources/` | Removido. | Não é usado na instalação por usuário. |
| 11 | **Electron 22.3.27 / Chromium 108** (2023, sem suporte, com dezenas de CVEs) | runtime | Trocado pelo **Electron 45.5.0** oficial (x64, SHA-256 conferido com `SHASUMS256.txt`), com Chromium atual e Node 24. Ícone e versão 3.2.20 reaplicados com o `rcedit` oficial. Saíram `libEGL.dll` e `libGLESv2.dll` (o ANGLE agora vem embutido). | Mantida. Interface, `@electron/remote`, WebHID e IPC testados. |
| 12 | O executável do Electron podia ser usado como Node.js genérico (`ELECTRON_RUN_AS_NODE`), e aceitava código via `NODE_OPTIONS` e `--inspect` | `Attack Shark Driver v4.exe` | Fuses: `RunAsNode` desligado, `NODE_OPTIONS` e `--inspect` desligados, **cookies criptografados** (DPAPI). | Mantida. A sessão de login da nuvem fica criptografada em disco. |
| 13 | `systeminformation.fsSize()` abria `powershell Get-WmiObject Win32_logicaldisk` para ler o espaço em disco | `index.ddfd561c.js` | Trocado por `fs.promises.statfs` nativo, sem processo. A biblioteca `systeminformation` inteira foi removida (junto com o texto `nmcli --show-secrets` que o sandbox apontava). | Mantida. Os valores batem com o WMI em todos os discos testados. |
| 14 | Laço de conexão ao `iot_manager` dava só 8 tentativas rápidas. No Chromium novo isso acabava em ~4 s, antes de o serviço subir. | `index.ddfd561c.js` | Mínimo de 8 tentativas, e novas tentativas a cada 0,5 s por até 30 s. | Necessário para o Electron 45. Com a mudança, o app conecta ao `iot_manager` aos ~11 s, igual ao Electron 22. |
| 15 | **Monitoramento de hardware** (`system_info_hid_rs.exe` + LibreHardwareMonitor e dependências .NET) só alimenta a tela de teclados com display (`deviceType.other.screen.canSyncSystemInfo`). O R98 HE não tem tela, então o serviço nunca era iniciado. Mesmo assim, ele pedia administrador e precisava de um driver de kernel para ler sensores | `iot_manager/`, `index.ddfd561c.js` | O `build.ps1` remove o executável e as 6 DLLs, e o download do LibreHardwareMonitor saiu da build. A conferência de arquivos que o app faz ao iniciar passou a apagar essas sobras na cópia em `%APPDATA%Attack Shark Driver v4iot_manager` em vez de recopiar tudo a cada abertura. O item 7 deixa de valer: o WinRing0 e o PawnIO não fazem mais parte do app. | Nenhuma no R98 HE. Só teclados com tela usavam essa função. |
| 10 | Instalador NSIS original (`tasklist`/`find`, `nsExec`, abre o app sozinho no fim) | instalador | Novo instalador NSIS só para o usuário, sem administrador, sem verificar processos e com "Executar" **desmarcado** no fim. | Mantida. Instala em `%LOCALAPPDATA%\Programs\Attack Shark Driver v4`, igual ao original. |

## Melhorias de interface (sem perder funções)

Aplicadas por `tools/apply_ui.cjs`, que é idempotente e roda depois de `tools/sanitize.cjs`. O código minificado do fabricante não é alterado; a camada nova fica em `dist/sanitized-ui.css` e `dist/sanitized-ui.js` (fontes em `tools/ui/`).

| Item | Como funciona |
|---|---|
| **Português do Brasil** | "Português" foi incluído na lista de idiomas do `CONFIG.json`; o dicionário já vinha no app (1.353 de 1.355 textos). O `strings_pt.json` (70 correções, gerado por `tools/make_strings_pt.cjs`) é carregado pelo próprio app por cima do dicionário e troca: termos de Portugal (Guardar → Salvar, "está a gerar" → "está gerando"), "Chave" → "Tecla", "Eixo/interruptor" → "switch", "imprensa" → "pressionamento", AI → IA, e os 2 textos que faltavam. Também corrige um bug do fabricante: o painel de IA buscava chaves com espaços e mostrava o texto em chinês. Os outros 10 idiomas continuam iguais. |
| **Tema claro/escuro** | Interruptor (☀/☾) no topo, à esquerda do seletor de idioma. A escolha fica salva. O tema escuro recolore só cores **neutras** (branco, cinza, preto) de estilos e ícones. Cores saturadas, como destaques, avisos e **cores de LED**, nunca são alteradas, e o teclado desenhado na tela fica totalmente de fora. Textos sobre fundos coloridos claros (os botões verde-água, o item ativo da barra lateral) continuam escuros. O painel de IA mantém o visual original. Na volta ao tema claro, as cores originais são restauradas exatamente. |
| **Bandeiras nos idiomas** | Bandeiras em SVG embutido no seletor e no rótulo do idioma atual, no lugar do globo. O chinês tradicional usa um selo "繁" neutro, e "Detecção automática" usa um globo. |
| **Assistente de IA no "Mais"** | A bolha flutuante foi escondida. O assistente continua igual e abre pela linha "Assistente de IA → Abrir" no cartão "Opções de inicialização". |
| **Logo novo da marca** | O logo fornecido (`tools/ui/assets/logo1200.webp`) foi recortado e convertido em duas versões com fundo transparente (`sx-logo-black.png` / `sx-logo-white.png`). Ele substitui por CSS os logos da barra lateral, da tela de boas-vindas e do login: **preto no tema claro, branco no tema escuro**. Para o logo preto ficar visível, no tema claro a **barra lateral e a tela de boas-vindas também ficam claras**. No tema escuro elas continuam escuras como no original. Os ícones do executável e da bandeja não mudaram. |
| **Janela redimensionável** | Dá para redimensionar arrastando as bordas, com tamanho mínimo de 1180×660 (ajustado à escala da tela). A interface reescala junto, com a mesma regra de zoom que o app usa ao abrir (altura ÷ 884). Por isso a janela deixou de ser transparente, já que no Windows janela transparente não pode ser redimensionada. |

Testado em execução com o R98 HE conectado: todas as páginas nos dois temas, a troca de tema e de idioma, a abertura do assistente pelo "Mais", o redimensionamento até o mínimo e um perfil novo (abre claro e já em português pelo idioma do Windows). O tema escuro acrescenta ~15 ms de atraso médio na interface, sem efeito perceptível; o volume de atualizações da tela vem do próprio app e não muda com o tema.

## Recursos adicionados em 01/12 (`tools/apply_features.cjs`)

| Item | Como funciona |
|---|---|
| Ícones | Ícone do app e do instalador: barbatana preta em quadrado branco arredondado. Bandeja: barbatana branca com fundo transparente. Gerados por `tools/make_icons.ps1`. |
| Teclas alteradas | O teclado na tela mostra o nome da **nova** função. A descrição ao passar o mouse continua. |
| Preview RGB | Na configuração do teclado, teclas personalizadas acendem em cores e as demais ficam apagadas, com a barra de luz no topo. |
| Botão giratório | Painel com as três ações (girar para cima, clique, girar para baixo) e a função atual de cada uma. |
| Login persistente | O app desistia de ler a sessão salva ~10 s após abrir, antes de o serviço local subir; agora espera até ~3 min. Chave "Manter conectado" na página Perfil. |
| Troca de perfil | Menu na bandeja, atalhos globais configuráveis (padrão Ctrl+Alt+1, Ctrl+Alt+2, Ctrl+Alt+PageDown) e aviso na tela (ligável, duração, posição). Nomes editáveis em Mais → Perfis e atalhos. Exige o app aberto ou na bandeja. |
| Tecla de microfone | Nova função "Mutar / ativar microfone" (o fabricante só mostrava "não suportado" no Windows). Usa `sx-mic.exe`, compilado no build a partir de `tools/sx-mic/sx-mic.cs` com o compilador C# do Windows; por ser compilado na hora, é o único arquivo que não sai idêntico byte a byte entre builds. Exige o app aberto. |
| Tema escuro | Paleta nova em tons de azul-ardósia, ícones e números legíveis. |
| Perfis salvos no computador | Quantos quiser: salvar, renomear, regravar, excluir e aplicar (botão "Meus perfis", bandeja ou atalho próprio). Guarda teclas, camada Fn, switches magnéticos, taxa de resposta e efeito de luz em `%APPDATA%\<app>\sx-perfis.json` (com cópia `.bak`). Aplicar grava no perfil interno atual usando a mesma rotina da "Configuração local" do app; na primeira vez, o conteúdo anterior é salvo como "Backup". As cores do modo de luz personalizada (tecla a tecla) não entram no perfil. |
| Exportar / importar | Arquivo `.json` com os perfis salvos, a configuração atual, macros e preferências (sem dados de login). Importar só adiciona; não apaga nem grava no teclado. |
| Preview de iluminação | Na página de iluminação, o efeito é animado sobre o desenho do teclado, seguindo cor, brilho, velocidade e direção. É uma **simulação** feita pelo app, aproximada; nada extra é enviado ao teclado. |
| Preferências após desligar | O app força a gravação em disco logo após cada mudança (antes, encerrar o processo poucos segundos depois perdia a preferência). |
| Capa do teclado | O teclado do app mostra o desenho feito pelo usuário (	ools/ui/assets/skin-dark.svg e skin-light.svg) exatamente como no arquivo, só sem o texto. As teclas do app ficam por cima e são movidas e ajustadas para cada tecla do desenho, então clique, seleção, nomes novos, marcadores e preview de luz continuam. A arte é desenhada uma vez como imagem, e a página não fica pesada. |
| Desempenho | A varredura que procura a página "Mais" e a chave de login deixou de rodar o tempo todo, e o recolorir do tema escuro ignora o teclado e roda no máximo 4 vezes por segundo. |
| Teclado preto ou branco | Botão na tela do teclado alterna entre automático (segue o tema), preto e branco. A escolha fica salva. O mesmo desenho vale em todas as páginas; a barra de luz fica mais fina onde falta espaço. Ao trocar de página, o desenho do app fica escondido até a capa estar pronta (sem piscar). |
| Memória | O app reescrevia o texto de cada tecla milhares de vezes por segundo (corrigido), regras de estilo com :has() faziam o navegador recalcular estilos sem parar (removidas) e agora há uma coleta de lixo periódica quando o app está parado ou escondido. O processo da página caiu de cerca de 1 GB para 0,6 GB (0,36 GB logo após a coleta). O restante é o próprio app: ~240 mil elementos de tela e duas fontes chinesas de 16 MB. |
| Preview de luz | Todos os efeitos seguem o padrão do Wave: arco-íris saturado, brilho suave e luz de fundo. |
| Ícones (ajuste) | Barra de tarefas: barbatana sem fundo, branca na barra escura e preta na clara. Atalhos da área de trabalho e do menu Iniciar usam um `.ico` próprio, para o Windows não mostrar o ícone antigo guardado em cache. |
| Redimensionar | O zoom definido na abertura é mantido: o texto não muda de tamanho. A janela tem largura mínima para nada ser cortado; em janelas estreitas, o desenho do teclado encolhe um pouco para o painel do botão giratório caber ao lado. O painel aparece só em "Teclas personalizadas". |
| Tema escuro (correções) | Teclado da aba de switches magnéticos, caixas "Nenhuma tecla selecionada" e barras de rolagem deixaram de ficar brancos. |
| Teclas marcadas | Teclas alteradas, desativadas e do sistema ganham um halo de cor em volta da tecla (sem pintar o botão), só nas abas de mapeamento (Teclas personalizadas e camada Fn). A tecla selecionada usa o mesmo brilho suave do preview de luz. |
| Botão do teclado | O botão "Teclado: automático/preto/branco" virou um ícone de teclado (preto, branco, ou metade e metade para automático). |
| Colunas laterais | Fora de "Teclas personalizadas" (onde fica o painel do botão giratório), os botões da direita do teclado passam a ficar em duas colunas quando há espaço. O painel de baixo ganha a altura e a aba de switches magnéticos não precisa mais de rolagem. Sem espaço, nada muda. |
| Número do switch | A etiqueta com o tipo de switch (e a linha da legenda) não aparece mais em "Teclas personalizadas"; continua nas outras abas. |
| Ice Shark Branco | Novo switch do R98 HE, cópia do Outemu: número 1, branco. O Outemu passou a ser o 7, amarelo. Os dois têm as mesmas configurações e são gravados no teclado com o mesmo código de switch; o que já estava salvo como padrão passa a ser Ice Shark. |
| Menu lateral das abas | Texto maior; no tema claro o menu fica claro com texto escuro (antes: bloco escuro com letras brancas). |
| Tema escuro ao trocar de página | O conteúdo novo e as folhas de estilo novas são escurecidos na hora, antes de a tela ser desenhada; não aparece mais o tema claro por um instante. |

## O que foi mantido de propósito
- Todos os auxiliares: música, cor da tela, monitor de teclas, informações do sistema e HID.
- Login e nuvem (`api3.rongyuan.tech`).
- Compartilhamento de imagens e GIFs na tela.
- Iluminação gerada por IA (`aidshk.qmk.top`). O código gerado roda num Worker isolado.
- Opção "iniciar com o Windows", que é opcional e fica nas configurações.
- Atualização de firmware.

## Alertas do Hybrid Analysis que eram alarme falso
- **`tasklist` / `find` / "acesso ao lsass":** o instalador padrão do electron-builder verifica se o app está aberto, e o `tasklist` abre um handle para cada processo ao listá-los.
- **`PROXYBYPASS` em ZoneMap:** valor padrão que o WinINet grava em qualquer processo que usa a internet.
- **DLLs `nsis7z`, `StdUtils`, `System`, `nsExec`, `SpiderBanner` em `%TEMP%`:** plugins normais do NSIS.
- **"Spawns many processes":** o instalador abria o app no final, o app iniciava os auxiliares e repetia o `netstat`. Resolvido pelos itens 3, 4 e 10.

## Pendências e limitações
- **Testado em execução** (Electron 45, perfil novo, teclado conectado): a interface carrega sem exceções de JavaScript. O app copia e inicia `iot_manager_rs` e `common_hid_rs`, conecta aos dois (portas 6015 e 3838) e troca centenas de feature reports HID com o teclado, igual ao Electron 22. Durante o uso não aparece nenhum `cmd`, `powershell`, `netstat` ou `taskkill`.
- **Ainda não testado em execução:** os serviços de música, cor da tela, monitor de teclas, e a atualização de firmware. Eles só sobem quando a função correspondente é ligada na interface.
- O app agora é **64-bit** (Electron x64) e não roda mais em Windows de 32 bits nem em Windows 7/8. O Electron atual exige Windows 10 ou mais novo.
- Quem já usava o app original vai precisar **fazer login de novo** na nuvem, porque os cookies agora são criptografados. As configurações locais (localStorage) continuam.
- A atualização de firmware baixa o arquivo por HTTPS de `api2.rongyuan.tech` sem assinatura própria. Foi mantida porque é uma função do produto.
- O novo instalador não é assinado. É normal o SmartScreen avisar.

## Recursos adicionados em 05/12 (`tools/ui/sx-*.js`)

| Item | Como funciona |
|---|---|
| Seguir a música (sensibilidade) | Dois sliders (0 a 25, padrão 8) na coluna "Editar iluminação" aparecem quando o efeito é um dos "Seguir a música" do teclado. Eles chamam o `Configure` do serviço de áudio do próprio driver (`rhythm_service`, gRPC-web em `127.0.0.1:3839`, o mesmo que o app usa) para mudar o ganho (1 a 20) e a liberação (0,5 a 0,99). O padrão do slider equivale aos padrões do serviço. O serviço esquece o ajuste ao reiniciar, então a escolha guardada é reaplicada a cada 10 s com o app aberto. Nada é gravado no firmware. O valor atual aparece ao lado do título. |
| Início silencioso | Opção em "Mais": quando o Windows inicia o app (entrada de inicialização com `--sx-autostart`), a janela não aparece e o app fica só na bandeja. |
| Teclas do Discord | Funções "Discord: microfone" e "Discord: áudio" silenciam só as sessões de áudio do Discord (`sx-discord.exe`, compilado no build). |
| Trocar perfil do teclado | Função "Trocar perfil do teclado" na lista de funções (Knob ou qualquer tecla), usando o terceiro código "abrir programa" do firmware (`[6,128,0,3]`). O teclado avisa cada pressão e o app decide pelo número de cliques: **1 clique** executa a função escolhida (padrão: mostrar o perfil atual na tela) e **2 cliques seguidos** executam outra (padrão: próximo perfil). As duas escolhas são únicas para todos os perfis, ficam no card do Botão Giratório (ao editar o Clique) e em "Meus perfis", e perfis salvos antes da função ganham-na sozinhos, guardando o que o Clique fazia como o 1 clique deles (`sx-profiles.js`, `sx-library.js`). O evento de "microfone" que o teclado manda logo depois da pressão é ignorado por 5 s. |
| Perfil por jogo | Aba "Perfil por jogo" em "Configurações do teclado". O app lê só os nomes dos programas abertos (`sx-procs.exe watch`: um único processo auxiliar, iniciado só com algum jogo marcado, que envia a lista a cada 3 s; iniciar um programa a cada checagem travava a tela), troca o perfil enquanto o jogo roda e volta ao perfil padrão ao fechar (se o jogo usa um perfil do teclado, a volta só muda de lugar e não grava nada). Nenhuma rede, nenhum PowerShell. |
| Teclas de mídia do Clique do knob | `sx-mic.exe key <nome>` aperta uma tecla de mídia (mudo, play/pausa, próxima, anterior, parar). Só aceita esses nomes. |
| Restaurar de fábrica | O botão pede confirmação (`sx-profiles.js`). Todo reset, inclusive o feito pelas teclas do próprio teclado, avisa `sx-library.js`, que desliga os perfis internos dos perfis salvos: a gravação automática não copia o teclado zerado. Um reset feito com o app fechado é reconhecido na primeira comparação (todas as personalizações sumiram de uma vez; as posições vazias que o teclado sempre lista não contam). |
| Perfil completo | O perfil salvo inclui barra de luz, estabilização do RT, modo anti-acionamento acidental e troca WASD/setas. Perfis antigos ganham esses dados quando estão ativos. |
| Troca de perfil | Luz, barra de luz, camada Fn e taxa de resposta são únicas no teclado; o app leva as de cada perfil ao trocar e grava só o que for diferente. Nada é aplicado nem salvo antes de o teclado ser lido por inteiro. Na troca pelas teclas do próprio teclado, o perfil que sai é salvo antes de o novo ser aplicado. |
| Gravação dos switches | O driver original só enviava os switches diferentes da última gravação completa e deixava valores antigos no teclado. Essa memória agora é limpa ao trocar de perfil, ao ajustar uma tecla e ao gravar um perfil inteiro. |
| Fonte do som | `sx-audio.exe` lê só o medidor de nível de cada saída de áudio (não grava som) e diz qual o serviço de música deve seguir. Só roda com o efeito de música ligado e uma fonte escolhida. |
| Serviço de música | A lista de aparelhos de áudio é consultada quando o Windows avisa uma mudança e uma vez por minuto (antes, a cada 5 s). O serviço para ao sair do efeito. |
| Desenho do teclado leve | `sx-kb.js` guarda na página só o estado visível de cada tecla: de 34.466 para cerca de 8.800 elementos. |
| Início mais rápido | `sx-main.js` inicia o serviço do teclado junto com a página, depois de conferir que os arquivos são os mesmos do pacote. A janela abre no último monitor usado. |
| Atualização automática | `sx-update.js` consulta os Releases do projeto, baixa o instalador, confere o SHA-256 e instala por cima mantendo os dados. Sem hash publicado, não instala. |
| Títulos "Perfis do teclado" | Rótulo acima do seletor de perfil na página inicial e na de iluminação (nós extras; os do app não são movidos). |
| Preview da barra de luz | Animação da barra de luz no desenho do teclado, na aba "Barra de luz". |
| Removido | Os 4 efeitos "do software" (Barras, Pulso de graves, Ondas do centro, Chuva na batida): só existiam na tela, não chegavam ao teclado. Os efeitos de fábrica não foram alterados. |
