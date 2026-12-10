# ArcNotes

A fast, Keep-style desktop notes app for Windows, built with Electron.

![ArcNotes screenshot](screenshot.png)

## Features
- Card grid with a "Take a note..." bar; click a card to open it (autosaves)
- Groups in the sidebar: drag notes onto them, rename, delete
- Multi-select with Ctrl+click: pin, group, colour or delete together
- Per-note colours, pinning, #tags, grid / list view
- Right-click menu: open, pin, rename, group, colour, duplicate, copy, save to PC, delete
- Accent colours re-tint the whole app
- Resizable / hideable sidebar
- Notes stored locally (`%appdata%\ArcNotes`), no account, no internet

## Tech
- Electron
- HTML, CSS, vanilla JavaScript
- electron-builder (Windows installer + portable exe)

## Run
```
npm install
npm start
```

## Build the .exe
1. Install Node.js (LTS)
2. Double-click `BUILD-EXE.bat`
3. Find the installer and portable exe in `dist/`

## Shortcuts
| Key | Action |
|---|---|
| Ctrl+N | New note |
| Ctrl+F | Search |
| Ctrl+S | Save open note to a file |
| Ctrl+B | Toggle sidebar |
| Esc | Close / clear |
| Delete | Delete selected notes |

## Author
Abhijeet — BCA student
