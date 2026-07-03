import { app, BrowserWindow, shell } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import fetch from 'node-fetch'; // Electron native or use http module if needed. We'll just wait-on using pure node.

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
let serverProcess;
let rustProcess;

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    title: "Anubis Security Engine",
    icon: path.join(__dirname, 'public', 'favicon.ico'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    autoHideMenuBar: true,
    backgroundColor: '#050505'
  });

  // Handle external links for OAuth
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Handle redirects to Google OAuth so they open in the default browser (Google blocks Electron webviews)
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.includes('accounts.google.com')) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  const isDev = !app.isPackaged;
  
  if (isDev) {
    // In development, wait for vite
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    // In production, the node server runs on 3000 too, serving the dist folder
    // We wait briefly for the server to bind the port
    const loadApp = () => {
      mainWindow.loadURL('http://localhost:3000').catch(() => {
        setTimeout(loadApp, 500);
      });
    };
    loadApp();
  }
}

function startServices() {
  const isDev = !app.isPackaged;
  
  // 1. Start Node.js Backend
  if (isDev) {
    // Rely on 'npm run dev' to be running separately, or spawn it.
    // For simplicity, we assume 'npm run dev' is running, OR we run it here:
    // serverProcess = spawn('npm', ['run', 'dev'], { shell: true, stdio: 'inherit' });
  } else {
    // In production, start the compiled server.js
    serverProcess = spawn('node', [path.join(__dirname, 'dist-server', 'server.js')], { 
      cwd: __dirname,
      stdio: 'pipe' 
    });
    serverProcess.stdout.on('data', data => console.log(`[SERVER]: ${data}`));
    serverProcess.stderr.on('data', data => console.error(`[SERVER ERR]: ${data}`));
  }

  // 2. Start Rust Engine
  const rustExecutable = isDev 
    ? path.join(__dirname, 'engine_rust', 'target', 'debug', 'anubis_engine' + (process.platform === 'win32' ? '.exe' : ''))
    : path.join(__dirname, 'engine_rust', 'target', 'release', 'anubis_engine' + (process.platform === 'win32' ? '.exe' : ''));
    
  rustProcess = spawn(rustExecutable, [], { 
    cwd: path.join(__dirname, 'engine_rust'),
    stdio: 'pipe' 
  });
  
  rustProcess.stdout.on('data', data => console.log(`[RUST]: ${data}`));
  rustProcess.stderr.on('data', data => console.error(`[RUST ERR]: ${data}`));
}

app.whenReady().then(() => {
  startServices();
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// Cleanup processes on exit
app.on('before-quit', () => {
  if (serverProcess) serverProcess.kill();
  if (rustProcess) rustProcess.kill();
});
