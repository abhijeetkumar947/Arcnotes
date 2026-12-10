const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1000,
    height: 660,
    minWidth: 640,
    minHeight: 420,
    backgroundColor: '#1a1418',
    title: 'ArcNotes',
    autoHideMenuBar: true,
    // Hide the grey system title bar; Windows still draws the
    // minimize / maximize / close buttons, coloured to match the app.
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#1a1418',
      symbolColor: '#f5eef2',
      height: 36
    },
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });
  Menu.setApplicationMenu(null);
  win.loadFile('index.html');
}

/* ---- Theme sync: title-bar buttons follow the accent theme ---- */
const HEX = /^#[0-9a-f]{6}$/i;
ipcMain.on('set-theme', (e, data) => {
  if (!win || e.sender !== win.webContents) return;
  const { bg, symbol } = data || {};
  if (!HEX.test(bg) || !HEX.test(symbol)) return;
  try { win.setBackgroundColor(bg); } catch {}
  try { win.setTitleBarOverlay({ color: bg, symbolColor: symbol, height: 36 }); } catch {}
});

/* ---- Save a note to a file on this PC ---- */
ipcMain.handle('save-note', async (e, data) => {
  if (!win || e.sender !== win.webContents) return { ok: false };
  const name = typeof data?.name === 'string' ? data.name : 'Untitled';
  const content = typeof data?.content === 'string' ? data.content : '';
  const safe = name.replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 80) || 'Untitled';
  const res = await dialog.showSaveDialog(win, {
    title: 'Save note',
    defaultPath: path.join(app.getPath('documents'), safe + '.txt'),
    filters: [
      { name: 'Text file', extensions: ['txt'] },
      { name: 'Markdown', extensions: ['md'] }
    ]
  });
  if (res.canceled || !res.filePath) return { ok: false, canceled: true };
  try {
    await fs.promises.writeFile(res.filePath, content.replace(/\r?\n/g, '\r\n'), 'utf8');
    return { ok: true, path: res.filePath };
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
});

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
