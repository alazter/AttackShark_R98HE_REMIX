# Attack Shark R98 HE — Driver v4 REMIX (sanitizado)

<p align="center">

[![Baixar para Windows](https://img.shields.io/badge/Baixar_para_Windows-instalador_.exe-14b8a6?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/alazter/AttackShark_R98HE_REMIX/releases/latest) [![Downloads](https://img.shields.io/github/downloads/alazter/AttackShark_R98HE_REMIX/total?style=for-the-badge&label=Downloads&color=334155)](https://github.com/alazter/AttackShark_R98HE_REMIX/releases)

</p>

Versão **sanitizada e melhorada** do software oficial **Attack Shark Driver v4 3.2.20** (teclado magnético R98 HE), sem perder nenhuma função do driver. Além da limpeza de segurança, traz **recursos que o original não tem**: perfis salvos no computador, atalhos e aviso na tela, preview animado da iluminação, ajuste real de sensibilidade do “Seguir a música”, início silencioso, atualização automática e mais (veja [Funcionalidades exclusivas](#funcionalidades-exclusivas-desta-versão)).

## Download

[![Baixar para Windows](https://img.shields.io/badge/Baixar_para_Windows-instalador_.exe-14b8a6?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/alazter/AttackShark_R98HE_REMIX/releases/latest) [![Downloads](https://img.shields.io/github/downloads/alazter/AttackShark_R98HE_REMIX/total?style=for-the-badge&label=Downloads&color=334155)](https://github.com/alazter/AttackShark_R98HE_REMIX/releases)

O contador mostra o total de downloads de todas as versões publicadas.

| Arquivo | SHA-256 |
|---|---|
| `AttackShark_v4_setup_3.2.20_sanitizado.exe` (147,7 MB) | `f442c365b095251022dbbe35678eb77e5d156c2aa2b4d2f1370cd470f0487b80` |

Instala em `%LOCALAPPDATA%\Programs\Attack Shark Driver v4`, só para o seu usuário e sem administrador. Requer Windows 10/11 64-bit. O instalador não é assinado, então o SmartScreen pode avisar (*Mais informações → Executar assim mesmo*).

> A release atual (**3.2.20-r8**) inclui todas as funcionalidades exclusivas descritas abaixo.

Para conferir o arquivo baixado:
```powershell
Get-FileHash .\AttackShark_v4_setup_3.2.20_sanitizado.exe -Algorithm SHA256
```

> O código-fonte deste repositório **não contém binários do fabricante**. Ele guarda a *receita*: scripts que pegam o instalador **original** e geram o instalador sanitizado, além da documentação de cada mudança. O instalador pronto fica só nas [Releases](https://github.com/alazter/AttackShark_R98HE_REMIX/releases), e você também pode gerá-lo sozinho (veja abaixo).

## Capturas de tela

| | |
|---|---|
| ![Configurações do teclado](docs/img/01-teclado.png) | ![Iluminação](docs/img/02-iluminacao.png) |
| **Configurações do teclado:** capa do teclado, painel do botão giratório, seletor “Perfis do teclado” e botão **Meus perfis**. | **Iluminação:** preview animado do efeito escolhido, com o seletor “Perfis do teclado”. |
| ![Meus perfis](docs/img/06-meus-perfis.png) | ![Mais: início silencioso](docs/img/05-mais.png) |
| **Meus perfis:** perfis do teclado e perfis salvos no computador. | **Mais:** início com o Windows, bandeja e **início silencioso**. |
| ![Seguir a música](docs/img/07-seguir-musica.png) | ![Barra de luz](docs/img/04-barra-de-luz.png) |
| **“Seguir a música”:** sliders **Sensibilidade** e **Queda** (0 a 25) na coluna “Editar iluminação”, com o valor atual ao lado do título. | **Barra de luz:** preview animado da barra no desenho do teclado. |

## Funcionalidades exclusivas desta versão

Tudo o que existe no driver original continua funcionando. O que segue foi **acrescentado** (código em [`tools/ui/`](tools/ui)):

### Perfis
- **Meus perfis:** guarde quantos perfis quiser no computador (teclas, camada Fn, switches magnéticos, taxa de resposta e efeito de luz). Salvar, renomear, regravar, excluir, clonar e aplicar no teclado. Ao aplicar, o conteúdo que estava no slot não se perde: volta para a lista (ou vira “Backup”).
- **Perfis ativos e reservas:** os perfis gravados na memória do teclado aparecem com ícone de teclado; os demais ficam só no software. Dá para enviar um perfil do software ao teclado.
- **Perfil por jogo:** na página **Configurações do teclado** há uma aba nova, **Perfil por jogo**. Marque os jogos que quer usar e escolha o perfil de cada um: enquanto o jogo estiver aberto, o teclado usa esse perfil, e ao fechar ele volta para o perfil padrão (por padrão, o que estava ativo antes). O jogo pode ser escolhido entre os programas abertos, pelo arquivo `.exe` ou digitando o nome do programa. O app só lê o nome dos programas em execução, a cada 5 segundos, e só enquanto houver um jogo marcado.
- **Bandeja do sistema:** o clique direito mostra os perfis internos do teclado e também os seus perfis salvos, direto no menu.
- **Seletor “Perfis do teclado”** na página inicial e na de iluminação, com o nome do perfil em uso, nomes editáveis e ajuda (?).
- **Troca rápida:** menu na bandeja, **atalhos globais** configuráveis (padrão `Ctrl+Alt+1`, `Ctrl+Alt+2`, `Ctrl+Alt+PageDown`) e **aviso na tela** ao trocar (duração e posição configuráveis).
- **Exportar / importar** (`.json`): perfis salvos, configuração atual, macros e preferências, sem dados de login. Importar só adiciona o que ainda não existe, sem criar cópias.
- **Perfil completo:** além das teclas, da camada Fn, dos switches e da luz, o perfil guarda a barra de luz, a estabilização do RT, o modo anti-acionamento acidental, a troca WASD/setas e a taxa de resposta. Tudo acompanha a troca de perfil, e um ajuste feito logo antes de trocar de perfil ou de fechar o app também é salvo.
- **Proteção contra restaurar de fábrica:** o botão pede confirmação, e a gravação automática não copia o teclado zerado para os perfis salvos.
- Preferências e perfis são gravados em disco na hora e **sobrevivem a desligar o computador**.

### Iluminação
- **Preview animado dos efeitos** sobre o desenho do teclado (cor, brilho, velocidade e direção), e também da **barra de luz**. É uma simulação; nada extra é enviado ao teclado.
- **“Seguir a música” com ajuste de verdade:** sliders **Sensibilidade** e **Queda** (0 a 25, padrão 8) que mudam o ganho e a liberação do serviço de áudio do próprio driver. O teclado passa a reagir mais forte, mais fraco, mais rápido ou mais lento à música. O valor atual aparece ao lado do título. Não grava nada no firmware.
- **Fonte do som** do “Seguir a música”: escolha qual saída de áudio a luz acompanha e qual usar quando a primeira ficar em silêncio.

### Teclado e teclas
- **Capa do teclado** desenhada à mão (preto, branco ou automático, seguindo o tema), com cliques, seleção e marcadores no lugar certo.
- Teclas alteradas mostram o **nome da nova função**; teclas personalizadas acendem em cores (**preview RGB**), com halo para teclas alteradas, desativadas e do sistema.
- **Painel do botão giratório** com as três ações (girar para cima, clique, girar para baixo) e a função de cada uma.
- **Tecla “Mutar / ativar microfone”:** o fabricante só mostrava “não suportado” no Windows.
- **Teclas do Discord:** silenciar o microfone ou o áudio **só do Discord**, sem mexer no volume do sistema nem em outros programas.
- **Botão giratório com 1 e 2 cliques:** na lista de funções do Knob, escolha **Trocar perfil do teclado**. **1 clique** executa uma função à sua escolha (mostrar o perfil atual, microfone, Discord, mudo, play/pausa, próxima ou anterior faixa, ou nada) e **2 cliques seguidos** fazem outra (por padrão, trocar para o próximo perfil, com aviso na tela). As duas escolhas aparecem no card do **Botão Giratório**, ao editar o Clique, e em **Meus perfis → Botão giratório**, e valem para todos os perfis de uma vez. Perfis antigos ganham a função sozinhos e guardam o que o Clique fazia antes como o 1 clique deles.
- Novo switch **Ice Shark Branco** na lista do R98 HE.

### Uso diário
- **Início silencioso:** abre só na bandeja quando o Windows inicia (opção em **Mais**).
- **Manter conectado:** o login continua após reabrir o app.
- **Atualização automática** pelos [Releases](https://github.com/alazter/AttackShark_R98HE_REMIX/releases) deste projeto: o app avisa, baixa, **confere o SHA-256** e instala por cima, mantendo seus dados. Botão de atualização e atalho do GitHub no topo.
- **Abre no último monitor** em que a janela estava.
- **Abertura e troca de página mais rápidas**, com o mesmo desenho do teclado usando cerca de um quarto dos elementos na tela.
- **Menos memória:** o processo da página caiu de ~1 GB para ~0,6 GB, e há limpeza periódica quando o app está parado ou escondido.
- Ícone novo do app, da bandeja e da barra de tarefas (claro/escuro), janela **redimensionável**, **tema claro/escuro**, **português do Brasil** e logo novo.

## O que muda em relação ao original

**Segurança**
- **Autoatualização remota sem verificação desativada.** O app original baixava um ZIP do servidor e sobrescrevia o próprio código e um `iot_driver.exe`, sem assinatura. A **atualização de firmware do teclado continua**.
- **Monitoramento de hardware removido.** O serviço `system_info_hid_rs.exe` e o LibreHardwareMonitor só existiam para mostrar CPU, GPU e placa-mãe em teclados com tela, que o R98 HE não tem. Com eles saiu também o driver de kernel WinRing0 (CVE-2020-14979) da versão original. Ninguém precisa instalar o PawnIO.
- **Fim dos comandos de shell:** sem `netstat` em loop, sem `powershell -ExecutionPolicy Bypass` e sem `taskkill` em processos alheios. Tudo foi trocado por código Node nativo.
- **Electron 22 (2023) → 45.5.0.** Os fuses `RunAsNode`, `NODE_OPTIONS` e `--inspect` foram desligados e os cookies passam a ser criptografados.
- **Navegação restrita:** a janela com acesso ao Node só abre arquivos locais, e links vão para o navegador do sistema.
- **Removidos:** propaganda do LeiGod, `elevate.exe` e a biblioteca `systeminformation`.
- **Instalador limpo:** só para o seu usuário, sem administrador.

**Interface**
- 🇧🇷 **Português do Brasil**, com 70+ correções sobre o dicionário do fabricante. Os outros idiomas foram mantidos.
- ☀/☾ **Tema claro/escuro**, com interruptor no topo. As cores de LED nunca são alteradas.
- **Bandeiras** no seletor de idiomas.
- **Logo novo:** preto no tema claro e branco no escuro.
- **Assistente de IA** acessível pelo menu **Mais**. A bolha flutuante foi removida.
- **Janela redimensionável** pelas bordas, com a interface escalando junto.

Detalhes de cada alteração e o motivo: [RELATORIO_SANITIZACAO.md](RELATORIO_SANITIZACAO.md). Hashes de todos os arquivos alterados: [MANIFESTO_ARQUIVOS.md](MANIFESTO_ARQUIVOS.md).

## Como gerar o instalador (opcional)

Para não depender do arquivo da release, gere o instalador a partir do original do fabricante. A partir do mesmo original, os arquivos gerados saem idênticos aos da release.

Pré-requisitos no `PATH`: **Node.js ≥ 20** (com npm), **7-Zip** (`7z`) e **NSIS** (`makensis`).

1. Baixe o instalador original `Attack Shark_v4_setup_3.2.20_WIN20260616.exe`.
   SHA-256 esperado: `b2550631ba456c2f5fb50390dd811f87c62990ef6d2506097516c8d0a17a450b`.
2. Rode:
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\build.ps1 -OriginalInstaller "C:\caminho\Attack Shark_v4_setup_3.2.20_WIN20260616.exe"
   ```
3. O instalador sai em `dist\Attack Shark_v4_setup_3.2.20_sanitizado.exe`.

O script confere o SHA-256 do original e baixa das fontes oficiais, também conferindo os hashes:
- Electron 45.5.0 (GitHub `electron/electron`, contra o `SHASUMS256.txt`);
- `rcedit` 2.0.0 (GitHub `electron/rcedit`).

A build é reproduzível: a partir do mesmo original, os arquivos gerados saem idênticos byte a byte.

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `tools/build.ps1` | Build completo a partir do instalador original |
| `tools/sanitize.cjs` | Patches de segurança no código do app (cada troca exige exatamente 1 ocorrência no original) |
| `tools/apply_features.cjs` | Aplica as funcionalidades exclusivas (perfis, preview de luz, capa do teclado, bandeja, atualização...) e compila os auxiliares em C# (`sx-mic`, `sx-discord`, `sx-procs`, `sx-audio`) |
| `tools/apply_ui.cjs` | Camada de interface: idioma, tema, bandeiras, logo, IA no "Mais", janela redimensionável |
| `tools/make_strings_pt.cjs` | Gera `strings_pt.json` com as correções de pt-BR |
| `tools/ui/` | Camada de interface: `sanitized-ui.*` (idioma, tema) e `sx-*.js` / `sx-features.css` (funcionalidades exclusivas), logos e arte do teclado |
| `tools/sx-mic/` | Fontes em C# dos auxiliares: microfone, Discord, programas abertos e saídas de áudio |
| `tools/make_icons.ps1` | Gera os ícones do app, da bandeja e da barra de tarefas |
| `docs/img/` | Capturas de tela usadas neste README |
| `tools/fuses.cjs` | Configura os fuses de segurança do Electron |
| `tools/installer.nsi` | Script do instalador NSIS |
| `tools/manifest.cjs` | Gera o manifesto de hashes (original × sanitizado) |

## Observações
- O app agora é **64-bit** e exige **Windows 10 ou mais novo**.
- O instalador gerado **não é assinado**, então o SmartScreen pode avisar.
- A **atualização de firmware** baixa o arquivo por HTTPS do servidor do fabricante, como no original. O fabricante não assina esse arquivo.

## Licença e marcas
Os scripts deste repositório estão sob a licença [MIT](LICENSE). "Attack Shark", o logo e o software original pertencem aos respectivos donos. Este é um projeto independente, sem vínculo com o fabricante. O código-fonte não inclui o software original. O instalador das Releases é uma versão modificada do instalador oficial, distribuída como está, sem garantias. Quem preferir pode gerá-lo a partir da própria cópia do instalador oficial com `tools\build.ps1`.
