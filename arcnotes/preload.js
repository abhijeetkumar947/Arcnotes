const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('arcnotes', {
  // Opens a "Save as" dialog and writes the note to a text file on this PC
  saveNote: (name, content) => ipcRenderer.invoke('save-note', { name, content }),
  // Keeps the Windows title-bar buttons in the same colour as the app
  setTheme: (bg, symbol) => ipcRenderer.send('set-theme', { bg, symbol })
});
