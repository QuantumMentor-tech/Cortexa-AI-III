const status = document.querySelector('#status');
const mic = document.querySelector('#mic');
const voice = document.querySelector('#voice');

window.compactVoice.onState((state) => {
  const connected = state.status === 'CONNECTED';
  const connecting = state.status === 'CONNECTING';
  status.textContent = connected
    ? state.muted ? 'Mic muted' : state.speaking ? 'Speaking' : 'Listening'
    : connecting ? 'Connecting…' : state.error ? 'Voice unavailable' : 'Voice off';
  status.dataset.live = String(connected && !state.muted);
  mic.disabled = !connected;
  mic.textContent = state.muted ? 'Unmute' : 'Mute';
  voice.disabled = connecting;
  voice.textContent = connected ? 'Stop' : 'Start';
});

for (const id of ['restore', 'voice', 'mic']) {
  document.querySelector('#' + id).addEventListener('click', () => window.compactVoice.action(id));
}
