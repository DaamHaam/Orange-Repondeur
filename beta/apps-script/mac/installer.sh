#!/bin/zsh
# Installe (ou réinstalle) « Import patients » : macOS le réveille quand Téléchargements change.
# Désinstaller : ./installer.sh retirer
set -e
NOM="fr.damienhamon.import-patients"
APP="$HOME/Applications/Import patients.app"
PLIST="$HOME/Library/LaunchAgents/$NOM.plist"
ICI="${0:A:h}"

launchctl bootout "gui/$UID/$NOM" 2>/dev/null || true
rm -rf "$APP" "$PLIST"
[[ "$1" == "retirer" ]] && { echo "Retiré."; exit 0; }

mkdir -p "$HOME/Applications"
# Une application à part : macOS n'autorise l'accès à Téléchargements et au Drive qu'à elle
osacompile -o "$APP" - <<'FIN'
set programme to quoted form of (POSIX path of (path to me) & "Contents/Resources/import_patients.py")
set message to do shell script "/usr/bin/python3 -I " & programme
if message is not "" then display notification message with title "Liste des patients"
FIN
cp "$ICI/import_patients.py" "$APP/Contents/Resources/"
/usr/libexec/PlistBuddy -c "Add :LSUIElement bool true" -c "Add :CFBundleIdentifier string $NOM" "$APP/Contents/Info.plist" 2>/dev/null \
  || /usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier $NOM" "$APP/Contents/Info.plist"
codesign --force --sign - "$APP"

cat > "$PLIST" <<FIN
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$NOM</string>
  <key>ProgramArguments</key>
  <array><string>$APP/Contents/MacOS/applet</string></array>
  <key>WatchPaths</key>
  <array><string>$HOME/Downloads</string></array>
  <key>RunAtLoad</key><true/>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/import-patients.log</string>
</dict>
</plist>
FIN
plutil -lint "$PLIST"
launchctl bootstrap "gui/$UID" "$PLIST"
echo "Installé."
