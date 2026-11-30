# Attack Shark R98 HE — Driver v4 REMIX (sanitizado)

Versão **sanitizada e melhorada** do software oficial **Attack Shark Driver v4 3.2.20** (teclado magnético R98 HE), sem perder nenhuma função do driver.

## Download

**[⬇ Baixar a versão mais recente (Releases)](https://github.com/alazter/AttackShark_R98HE_REMIX/releases/latest)**

| Arquivo | SHA-256 |
|---|---|
| `AttackShark_v4_setup_3.2.20_sanitizado.exe` (149,2 MB) | `76ba8e954ea132ce9ee19cc7ea36d827cf62a097c014c66158406d1192f7047b` |

Instala em `%LOCALAPPDATA%\Programs\Attack Shark Driver v4`, só para o seu usuário e sem administrador. Requer Windows 10/11 64-bit. O instalador não é assinado, então o SmartScreen pode avisar (*Mais informações → Executar assim mesmo*).

Para conferir o arquivo baixado:
```powershell
Get-FileHash .\AttackShark_v4_setup_3.2.20_sanitizado.exe -Algorithm SHA256
```

> O código-fonte deste repositório **não contém binários do fabricante**. Ele guarda a *receita*: scripts que pegam o instalador **original** e geram o instalador sanitizado, além da documentação de cada mudança. O instalador pronto fica só nas [Releases](https://github.com/alazter/AttackShark_R98HE_REMIX/releases), e você também pode gerá-lo sozinho (veja abaixo).

## O que muda em relação ao original

**Segurança**
- **Autoatualização remota sem verificação desativada.** O app original baixava um ZIP do servidor e sobrescrevia o próprio código e um `iot_driver.exe`, sem assinatura. A **atualização de firmware do teclado continua**.
- **Driver de kernel WinRing0 (CVE-2020-14979) removido:** o LibreHardwareMonitor foi atualizado de 0.9.4 para 0.9.6, que usa o driver assinado **PawnIO**.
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
- LibreHardwareMonitor 0.9.6;
- `rcedit` 2.0.0 (GitHub `electron/rcedit`).

A build é reproduzível: a partir do mesmo original, os arquivos gerados saem idênticos byte a byte.

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `tools/build.ps1` | Build completo a partir do instalador original |
| `tools/sanitize.cjs` | Patches de segurança no código do app (cada troca exige exatamente 1 ocorrência no original) |
| `tools/apply_ui.cjs` | Camada de interface: idioma, tema, bandeiras, logo, IA no "Mais", janela redimensionável |
| `tools/make_strings_pt.cjs` | Gera `strings_pt.json` com as correções de pt-BR |
| `tools/ui/` | `sanitized-ui.css` / `sanitized-ui.js` e os arquivos do logo |
| `tools/fuses.cjs` | Configura os fuses de segurança do Electron |
| `tools/installer.nsi` | Script do instalador NSIS |
| `tools/manifest.cjs` | Gera o manifesto de hashes (original × sanitizado) |

## Observações
- **Temperaturas de CPU e placa-mãe** na tela do teclado exigem o driver **PawnIO** instalado (https://pawnio.eu). Sem ele, GPU, uso, memória e disco continuam funcionando.
- O app agora é **64-bit** e exige **Windows 10 ou mais novo**.
- O instalador gerado **não é assinado**, então o SmartScreen pode avisar.
- A **atualização de firmware** baixa o arquivo por HTTPS do servidor do fabricante, como no original. O fabricante não assina esse arquivo.

## Licença e marcas
Os scripts deste repositório estão sob a licença [MIT](LICENSE). "Attack Shark", o logo e o software original pertencem aos respectivos donos. Este é um projeto independente, sem vínculo com o fabricante. O código-fonte não inclui o software original. O instalador das Releases é uma versão modificada do instalador oficial, distribuída como está, sem garantias. Quem preferir pode gerá-lo a partir da própria cópia do instalador oficial com `tools\build.ps1`.
