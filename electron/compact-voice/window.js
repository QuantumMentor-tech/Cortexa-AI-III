const path = require('node:path');
const { BrowserWindow, ipcMain, screen } = require('electron');

function registerCompactVoice(getMainWindow) {
  let panel;
  let state = { status: 'DISCONNECTED', muted: false, speaking: false };
  const isMain = (event) => {
    const main = getMainWindow();
    return main && !main.isDestroyed() && event.sender === main.webContents
      && event.senderFrame === main.webContents.mainFrame;
  };
  const isPanel = (event) => panel && !panel.isDestroyed() && event.sender === panel.webContents;
  const restore = () => {
    const main = getMainWindow();
    if (!main || main.isDestroyed()) return;
    if (main.isMinimized()) main.restore();
    main.show();
    main.focus();
  };

  ipcMain.handle('compact-voice:open', (event) => {
    if (!isMain(event)) return false;
    const main = getMainWindow();
    if (panel && !panel.isDestroyed()) {
      panel.showInactive();
      main.minimize();
      return true;
    }

    const workArea = screen.getDisplayMatching(main.getBounds()).workArea;
    const width = 300;
    const window = new BrowserWindow({
      width, height: 58, x: workArea.x + workArea.width - width - 18, y: workArea.y + 18,
      frame: false, resizable: false, maximizable: false, minimizable: false,
      skipTaskbar: true, alwaysOnTop: true, show: false, backgroundColor: '#101620',
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true, nodeIntegration: false, sandbox: true,
      },
    });
    panel = window;
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (event) => event.preventDefault());
    const finish = () => {
      if (!window.isDestroyed()) {
        window.webContents.send('compact-voice:state', state);
        window.showInactive();
        if (!main.isDestroyed()) main.minimize();
      }
    };
    const closeForMain = () => { if (!window.isDestroyed()) window.destroy(); };
    const closeOnRestore = () => { if (!window.isDestroyed()) window.destroy(); };
    main.once('closed', closeForMain);
    main.on('restore', closeOnRestore);
    window.on('closed', () => {
      panel = undefined;
      if (!main.isDestroyed()) {
        main.removeListener('closed', closeForMain);
        main.removeListener('restore', closeOnRestore);
      }
    });
    window.loadFile(path.join(__dirname, 'index.html')).then(finish).catch(() => closeForMain());
    return true;
  });

  ipcMain.on('compact-voice:update', (event, next) => {
    if (!isMain(event)) return;
    state = {
      status: ['CONNECTED', 'CONNECTING', 'DISCONNECTED', 'ERROR'].includes(next?.status) ? next.status : 'DISCONNECTED',
      muted: next?.muted === true, speaking: next?.speaking === true,
      error: Boolean(next?.error),
    };
    if (panel && !panel.isDestroyed()) panel.webContents.send('compact-voice:state', state);
  });
  ipcMain.on('compact-voice:action', (event, action) => {
    if (!isPanel(event)) return;
    if (action === 'restore') {
      restore();
      if (panel && !panel.isDestroyed()) panel.destroy();
      return;
    }
    const main = getMainWindow();
    if (main && !main.isDestroyed() && ['mic', 'voice'].includes(action)) {
      main.webContents.send('compact-voice:command', action);
    }
  });
}

module.exports = { registerCompactVoice };
