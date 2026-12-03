import { Game } from './engine/Game.js';
import { installBrowserInteractionGuards } from './platform/BrowserInteraction.js';
installBrowserInteractionGuards();
new Game(document.querySelector('#gameCanvas')).start();
// Desktop already serves every asset from the installed package, without network access.
if('serviceWorker' in navigator&&window.isSecureContext&&!navigator.userAgent.includes('Electron/')){navigator.serviceWorker.register('./sw.js').catch(()=>{/* Online gameplay remains available when offline storage is unavailable. */});}
