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
| `system_info_hid_rs.exe` | 3850 | CPU/GPU/disco na tela do teclado (pede administrador) |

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
- **Temperaturas de CPU e placa-mãe exigem o driver PawnIO** instalado no Windows (https://pawnio.eu, assinado, instalação única com administrador). Sem ele, a tela continua mostrando GPU, uso de CPU, memória e disco, mas as temperaturas que dependem de acesso de baixo nível ficam em branco. Com o PawnIO instalado, a função fica completa e sem a vulnerabilidade do WinRing0.
- **Testado em execução** (Electron 45, perfil novo, teclado conectado): a interface carrega sem exceções de JavaScript. O app copia e inicia `iot_manager_rs` e `common_hid_rs`, conecta aos dois (portas 6015 e 3838) e troca centenas de feature reports HID com o teclado, igual ao Electron 22. Durante o uso não aparece nenhum `cmd`, `powershell`, `netstat` ou `taskkill`.
- **Ainda não testado em execução:** os serviços de música, cor da tela, monitor de teclas e informações do sistema (este último com o LHM 0.9.6), e a atualização de firmware. Eles só sobem quando a função correspondente é ligada na interface.
- O app agora é **64-bit** (Electron x64) e não roda mais em Windows de 32 bits nem em Windows 7/8. O Electron atual exige Windows 10 ou mais novo.
- Quem já usava o app original vai precisar **fazer login de novo** na nuvem, porque os cookies agora são criptografados. As configurações locais (localStorage) continuam.
- `system_info_hid_rs.exe` continua pedindo administrador. Foi o fabricante que definiu isso no manifesto, e é exigência do acesso a sensores.
- A atualização de firmware baixa o arquivo por HTTPS de `api2.rongyuan.tech` sem assinatura própria. Foi mantida porque é uma função do produto.
- O novo instalador não é assinado. É normal o SmartScreen avisar.
