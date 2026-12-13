const player = createPlayer(J, document.body.dataset.style, document.querySelector('canvas'));
const bridge = window.chrome.webview;
let pending = false, until = 0;
function schedule() {
    if (!pending) requestAnimationFrame(draw);
    pending = true;
}
function draw(now) {
    pending = false;
    player.render(now, innerWidth, innerHeight);
    if (now < until) schedule();
}
bridge.addEventListener('message', ({data}) => {
    if (data?.type !== 'edo.widget' || data.version !== 1) return;
    player.configure(data.parameters || {});
    schedule();
});
bridge.postMessage('edo.widget.subscribe.v1');
window.edo.lyrics.subscribe(state => {
    const now = performance.now();
    player.update(state, now);
    until = state.enabled && state.connected && !state.paused ? now + 150 : 0;
    schedule();
});
addEventListener('resize', schedule);
