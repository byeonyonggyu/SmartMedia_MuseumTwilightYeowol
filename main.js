import { app, BrowserWindow, Menu, session } from 'electron';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.ogg': 'audio/ogg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

let gameWindow = null;
let staticServer = null;
const GAME_SERVER_PORT = 43118;
const localDeveloper = process.env.YEOWOL_LOCAL_DEVELOPER === '1';
if (localDeveloper) app.setPath('userData', path.join(app.getAppPath(), '.developer-profile'));

function syncNativeFullscreen(active) {
  if (!gameWindow || gameWindow.isDestroyed()) return;
  // Responsive layout already uses the live viewport. Scaling the renderer
  // from the previous window size made F11 depend on whether the window had
  // been maximized first and changed the enemy ground line independently.
  gameWindow.webContents.setZoomFactor(1);
  void gameWindow.webContents.executeJavaScript(
    `document.documentElement.classList.toggle('native-f11', ${Boolean(active)})`
  ).catch(() => {});
}

function resolvePublicFile(rootDirectory, requestUrl) {
  const url = new URL(requestUrl ?? '/', 'http://127.0.0.1');
  const decodedPath = decodeURIComponent(url.pathname);
  const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const parts = relativePath.split('/');
  const runtimeFile = parts.length === 1 && /^(?:index\.html|sw\.js|manifest\.webmanifest|[a-z-]+\.css)$/.test(relativePath);
  const runtimeAsset = ['assets', 'data', 'js'].includes(parts[0]) && parts.length > 1 &&
    parts.every(part => part && !part.startsWith('.') && !part.includes('\\'));
  if (!runtimeFile && !runtimeAsset && !(localDeveloper && relativePath === 'developer.local.js')) return null;
  const filePath = path.resolve(rootDirectory, relativePath);
  const rootPrefix = `${path.resolve(rootDirectory)}${path.sep}`;

  if (filePath !== path.resolve(rootDirectory) && !filePath.startsWith(rootPrefix)) {
    return null;
  }

  return filePath;
}

async function serveStaticFile(request, response, rootDirectory) {
  let filePath;

  try {
    filePath = resolvePublicFile(rootDirectory, request.url);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }

  if (!filePath) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  try {
    const fileStats = await stat(filePath);
    if (fileStats.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    const finalStats = await stat(filePath);
    if (!finalStats.isFile()) {
      throw new Error('Not a file');
    }

    const type = MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
    const media = type === 'audio/mpeg' || type === 'video/mp4';
    const range = media && /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
    const start = range ? Number(range[1]) : 0;
    const end = range && range[2] ? Math.min(Number(range[2]), finalStats.size - 1) : finalStats.size - 1;
    if (range && (start >= finalStats.size || end < start)) {
      response.writeHead(416, { 'Content-Range': `bytes */${finalStats.size}` }).end();
      return;
    }

    response.writeHead(range ? 206 : 200, {
      'Cache-Control': 'no-store',
      'Content-Length': range ? end - start + 1 : finalStats.size,
      'Content-Type': type,
      ...(media ? { 'Accept-Ranges': 'bytes' } : {}),
      ...(range ? { 'Content-Range': `bytes ${start}-${end}/${finalStats.size}` } : {}),
      'X-Content-Type-Options': 'nosniff'
    });

    if (request.method === 'HEAD') {
      response.end();
      return;
    }

    createReadStream(filePath, range ? { start, end } : undefined).pipe(response);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
}

function startStaticServer() {
  const rootDirectory = app.getAppPath();

  return new Promise((resolve, reject) => {
    staticServer = http.createServer((request, response) => {
      void serveStaticFile(request, response, rootDirectory);
    });
    staticServer.once('error', reject);
    // Keep the origin stable between launches. IndexedDB and localStorage are
    // scoped to the origin, so an ephemeral port made every restart look like
    // a new installation and hid the player's existing save slots.
    staticServer.listen(GAME_SERVER_PORT, '127.0.0.1', () => {
      const address = staticServer.address();
      if (!address || typeof address === 'string') {
        reject(new Error('로컬 게임 서버 포트를 확인할 수 없습니다.'));
        return;
      }
      resolve(`http://127.0.0.1:${address.port}/`);
    });
  });
}

async function createGameWindow(gameUrl) {
  gameWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    autoHideMenuBar: true,
    backgroundColor: '#080b13',
    icon: path.join(app.getAppPath(), 'assets', 'yeowol-app-icon.png'),
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  gameWindow.setMenuBarVisibility(false);
  gameWindow.setAspectRatio(16 / 9);
  gameWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      gameWindow?.setFullScreen(!gameWindow.isFullScreen());
    }
  });
  gameWindow.on('enter-full-screen', () => setTimeout(() => syncNativeFullscreen(true), 0));
  gameWindow.on('leave-full-screen', () => setTimeout(() => syncNativeFullscreen(false), 0));
  gameWindow.once('ready-to-show', () => gameWindow?.show());
  gameWindow.on('closed', () => {
    gameWindow = null;
  });

  await gameWindow.loadURL(gameUrl);
  if (localDeveloper) {
    await gameWindow.webContents.executeJavaScript("import('./developer.local.js').then(module => module.prepareDeveloperSlot())");
  }
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (gameWindow) {
      if (gameWindow.isMinimized()) gameWindow.restore();
      gameWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    // Runtime modules must match the installed build, including first launch after update.
    // Only HTTP cache is cleared; IndexedDB saves and local preferences remain intact.
    await session.defaultSession.clearCache();
    await session.defaultSession.clearStorageData({origin:`http://127.0.0.1:${GAME_SERVER_PORT}`,storages:['serviceworkers','cachestorage']});
    Menu.setApplicationMenu(null);
    const gameUrl = await startStaticServer();
    await createGameWindow(gameUrl);

    app.on('activate', async () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        await createGameWindow(gameUrl);
      }
    });
  }).catch((error) => {
    console.error(error);
    app.quit();
  });
}

app.on('window-all-closed', () => {
  app.quit();
});

app.on('will-quit', () => {
  staticServer?.close();
  staticServer = null;
});
