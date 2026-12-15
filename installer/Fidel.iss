; Fidel Windows installer (Inno Setup 6)
; Build order: 1) installer\build-windows.ps1   2) iscc installer\Fidel.iss
; Per-user install: no admin rights needed, works on school/shop laptops.
#define MyAppName "Fidel"
#define MyAppVersion "0.5.0"
#define MyAppPublisher "Fidel contributors (open source, Apache-2.0)"

[Setup]
AppId={{8F3A2C41-6B7D-4E9A-A1C2-3D5E7F90AB12}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={localappdata}\Programs\Fidel
DefaultGroupName=Fidel
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=Fidel-Setup-v{#MyAppVersion}
SetupIconFile=fidel.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
UninstallDisplayIcon={app}\installer\fidel.ico

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Shortcuts:"

[Files]
Source: "..\dist\Fidel-Windows\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion
Source: "fidel.ico"; DestDir: "{app}\installer"; Flags: ignoreversion

[Icons]
Name: "{group}\Fidel"; Filename: "{app}\START-FIDEL.bat"; WorkingDir: "{app}"; IconFilename: "{app}\installer\fidel.ico"
Name: "{autodesktop}\Fidel"; Filename: "{app}\START-FIDEL.bat"; WorkingDir: "{app}"; IconFilename: "{app}\installer\fidel.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\START-FIDEL.bat"; Description: "Start Fidel now"; Flags: postinstall shellexec skipifsilent

[UninstallDelete]
; Keep the user's data (fidel-data with keys, memory, history) on uninstall.
; It is only removed if the user deletes the folder by hand.
Type: files; Name: "{app}\eval-results.json"
