// Simulator for update progress

const { ipcRenderer } = require('electron');

// Simulate a download progress over 5 seconds
let progress = 0;
const interval = setInterval(() => {
  progress += 10;
  if (progress <= 100) {
    if (window.electronAPI) {
        // Find a way to dispatch or simulate the reception of the IPC event
        // This is tricky from a bare script, so maybe we log instructions instead.
        console.log(`Simulating download progress: ${progress}%`);
        window.dispatchEvent(new CustomEvent('simulate-progress', { detail: { percent: progress } }));
    }
  } else {
    clearInterval(interval);
  }
}, 500);
