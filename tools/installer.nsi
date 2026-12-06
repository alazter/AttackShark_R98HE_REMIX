; Clean per-user installer for the sanitized Attack Shark Driver v4 3.2.20 (R98 HE).
; Build: makensis /DROOT="<project dir>" installer.nsi
; - No admin (RequestExecutionLevel user), installs to %LOCALAPPDATA%\Programs like the original.
; - No process enumeration (tasklist/find), no nsExec, no auto-launch (Run checkbox is unchecked).
Unicode true
!include "MUI2.nsh"

!ifndef ROOT
  !error "Pass /DROOT=<project dir>"
!endif
!ifndef BUILD
  !define BUILD "${ROOT}\build\app"
!endif
!ifndef OUTDIR
  !define OUTDIR "${ROOT}\dist"
!endif
!define APPNAME "Attack Shark Driver v4"
!define APPEXE  "Attack Shark Driver v4.exe"
; icon file of our own for the shortcuts: Windows keeps the vendor icon cached for the .exe path
!define APPICO  "resources\app\dist\sx-app.ico"
!define VERSION "3.2.20"
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\AttackSharkDriverV4-Sanitized"

Name "${APPNAME} ${VERSION} (sanitizado)"
OutFile "${OUTDIR}\Attack Shark_v4_setup_${VERSION}_sanitizado.exe"
InstallDir "$LOCALAPPDATA\Programs\${APPNAME}"
InstallDirRegKey HKCU "${UNINSTKEY}" "InstallLocation"
RequestExecutionLevel user
SetCompressor /SOLID lzma
ManifestDPIAware true

VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME} (sanitizado)"
VIAddVersionKey "FileDescription" "Instalador sanitizado do ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "Comments" "Repacote sanitizado do instalador original SHA-256 b2550631ba456c2f5fb50390dd811f87c62990ef6d2506097516c8d0a17a450b"

!define MUI_ICON "${ROOT}\tools\installer_icon.ico"
!define MUI_UNICON "${ROOT}\tools\installer_icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APPEXE}"
!define MUI_FINISHPAGE_RUN_NOTCHECKED

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "English"

Section "Install"
  SetOutPath "$INSTDIR"
  SetOverwrite on
  File /r "${BUILD}\*.*"
  File "/oname=$INSTDIR\LEIA-ME_SANITIZACAO.md" "${ROOT}\RELATORIO_SANITIZACAO.md"

  WriteUninstaller "$INSTDIR\Uninstall ${APPNAME}.exe"

  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\${APPEXE}" "" "$INSTDIR\${APPICO}" 0
  CreateShortcut "$SMPROGRAMS\${APPNAME}\Desinstalar ${APPNAME}.lnk" "$INSTDIR\Uninstall ${APPNAME}.exe"
  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${APPEXE}" "" "$INSTDIR\${APPICO}" 0

  WriteRegStr HKCU "${UNINSTKEY}" "DisplayName" "${APPNAME} (sanitizado)"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINSTKEY}" "Publisher" "Repacote local (original: Shenzhen Rongyuan Technology)"
  WriteRegStr HKCU "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${APPICO}"
  WriteRegStr HKCU "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Uninstall ${APPNAME}.exe"'
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoRepair" 1
  ; tell Windows to redraw the icons (SHCNE_ASSOCCHANGED)
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\${APPNAME}.lnk"
  Delete "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk"
  Delete "$SMPROGRAMS\${APPNAME}\Desinstalar ${APPNAME}.lnk"
  RMDir "$SMPROGRAMS\${APPNAME}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNINSTKEY}"
SectionEnd
