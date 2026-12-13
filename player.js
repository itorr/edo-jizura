// The host already parsed the lyrics. Preserve literal slashes, brackets and punctuation.
function createPlayer(J, style, canvas) {
    J.parseLyrics = text => ({ meta: {}, lines: [{
        text, src: 0, lrc: 0, note: null, impact: false, emph: [], manual: null, gapBefore: false,
    }] });
    const renderer = new J.Renderer();
    const ctx = canvas.getContext('2d');
    const project = J.defaultProject();
    Object.assign(project, { style, extra: true, extra2: true, horror: style.startsWith('hr'), fps: 30 });
    Object.assign(project.timing, { offset: 0, tail: 0 });
    project.fx.flash = false;
    let state, received, plan, lastFrame, previous, settings = {};

    function render(now, width, height) {
        const s = state;
        const ms = s?.enabled && s.connected && Number.isFinite(s.positionMs)
            ? (s.wordPositionMs ?? s.positionMs) + (s.paused ? 0 : Math.min(150, Math.max(0, now - received))) : -1;
        const next = s?.nextWordLine;
        const upcoming = next && ms >= next.startMs;
        const start = upcoming ? next.startMs : s?.lineStartMs;
        const text = upcoming ? next.text : s?.line;
        const boundary = upcoming ? next.endMs : s?.nextLineStartMs;
        const end = boundary > start ? boundary : s?.durationMs > start ? s.durationMs : start + 10000;
        if (!text?.trim() || !(ms >= start && ms < end)) {
            if (lastFrame) ctx.clearRect(0, 0, canvas.width, canvas.height);
            lastFrame = null;
            return;
        }
        const seed = settings.seed ?? 0;
        const center = settings.centerFree === true;
        const translation = !upcoming && settings.translation !== false ? s.lineTranslation : '';
        if (!previous || previous.start !== start || previous.end !== end || previous.text !== text ||
            previous.title !== s.title || previous.artist !== s.artist || previous.source !== s.source ||
            previous.width !== width || previous.height !== height || previous.seed !== seed || previous.center !== center) {
            const hash = [...[s.title, s.artist, text].join('|')].reduce((h,c)=>J.h(h,c.codePointAt(0)), J.h(seed,start));
            Object.assign(project, { lyrics: text, seed: hash, centerFree: center });
            project.timing.lastDur = (end - start) / 1000;
            const scale = Math.min(width, height) / 1080;
            J.designSize = () => [width / scale, height / scale];
            plan = J.plan(project);
            previous = { start, end, text, title: s.title, artist: s.artist, source: s.source, width, height, seed, center, scale };
            if (canvas.width !== width) canvas.width = width;
            if (canvas.height !== height) canvas.height = height;
            lastFrame = null;
        }
        const frame = Math.floor((ms - start) * 0.03);
        if (lastFrame?.frame === frame && lastFrame.translation === translation) return;
        renderer.frame(ctx, plan, frame / 30, { scale: previous.scale, transparent: true, noHud: true });
        if (translation) {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.font = '600 ' + Math.min(width / 24, height / 25) + 'px "Microsoft YaHei UI", sans-serif';
            ctx.shadowColor = '#000';
            ctx.shadowBlur = 5;
            ctx.fillStyle = '#fff';
            ctx.fillText(translation, width / 2, height * 0.95, width * 0.94);
            ctx.restore();
        }
        lastFrame = { frame, translation };
    }
    return {
        update(value, now) { state = value; received = now; },
        configure(value) { settings = value; },
        render,
    };
}
