// The host already parsed the lyrics. Preserve literal slashes, brackets and punctuation.
function createPlayer(J, canvas) {
    J.parseLyrics = text => ({ meta: {}, lines: [{
        text, src: 0, lrc: 0, note: null, impact: false, emph: [], manual: null, gapBefore: false,
    }] });
    const renderer = new J.Renderer();
    const ctx = canvas.getContext('2d');
    const project = J.defaultProject();
    Object.assign(project, { extra: true, extra2: true, fps: 30 });
    Object.assign(project.timing, { offset: 0, tail: 0 });
    project.fx.flash = false;
    let state, received, plan, lastFrame, previous, settings = {};

    // Shuffle once per track and seed. Index by lyric number so seeking is deterministic.
    const themes = Object.keys(J.STYLES);
    const pools = {
        soft: ['sakura','ocean','sunset','forest','vapor','candy'],
        neon: ['magenta','mint','synth80','acid','mono','hud'],
        ink: ['paper','specimen','newsprint','kraft','sumi','blueprint'],
        dark: ['noir','crimson','hrRuin','hrNightRec','hrCurse','gold'],
    };
    let order, trackSeed, enabled = themes;
    const defaults = {...project.fx};
    function configure(value) {
        const changed = key => settings[key] !== value[key];
        if (changed('theme') || changed('themeIndex') || themes.some(id=>changed('use_'+id))) {
            const pool = value.theme === 'fixed' ? [themes[(value.themeIndex ?? 1)-1]] : pools[value.theme] ?? themes;
            enabled = pool.filter(id=>id && value['use_'+id] !== false);
            trackSeed = undefined;
            previous = null;
        }
        if (['interval','motion','glitch','chroma','decor','density','fps'].some(changed)) {
            previous = null;
            for (const key of ['motion','glitch','chroma','decor','density'])
                project.fx[key] = value[key] == null ? defaults[key] : value[key] / 100;
            project.fx.koma = value.fps ?? 12;
        }
        if (['translationSize','translationY','translationColor'].some(changed) && lastFrame)
            lastFrame.frame = -1;
        settings = value;
    }
    function themeFor(s, seed, number, fallback) {
        if (enabled.length === 1) return enabled[0];
        const key = [...[s.title, s.artist].join('|')].reduce((h,c)=>J.h(h,c.codePointAt(0)), seed);
        if (key !== trackSeed) {
            trackSeed = key;
            order = [...enabled];
            const rng = J.rng(key);
            for (let i = order.length - 1; i > 0; i--) {
                const j = rng.int(0,i);
                [order[i],order[j]] = [order[j],order[i]];
            }
        }
        return order[(number ? Math.floor((number - 1) / (settings.interval ?? 1)) : fallback >>> 0) % order.length];
    }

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
        if (!enabled.length || (upcoming && !s.lineNumber) || !text?.trim() || !(ms >= start && ms < end)) {
            if (lastFrame) ctx.clearRect(0, 0, canvas.width, canvas.height);
            lastFrame = null;
            return;
        }
        // After a blank cue the host only supplies the next number on confirmation.
        const number = upcoming ? s.lineNumber + 1 : s.lineNumber;
        const seed = settings.seed ?? 0;
        const center = settings.centerFree === true;
        const translation = !upcoming && settings.translation !== false ? s.lineTranslation : '';
        if (!previous || previous.number !== number || previous.start !== start || previous.end !== end || previous.text !== text ||
            previous.title !== s.title || previous.artist !== s.artist || previous.source !== s.source ||
            previous.width !== width || previous.height !== height || previous.seed !== seed || previous.center !== center) {
            const hash = [...[s.title, s.artist, text].join('|')].reduce((h,c)=>J.h(h,c.codePointAt(0)), J.h(seed,start));
            const style = themeFor(s, seed, number, hash);
            Object.assign(project, { style, horror: style.startsWith('hr'), lyrics: text, seed: hash, centerFree: center });
            project.timing.lastDur = (end - start) / 1000;
            const scale = Math.min(width, height) / 1080;
            J.designSize = () => [width / scale, height / scale];
            plan = J.plan(project);
            previous = { number, start, end, text, title: s.title, artist: s.artist, source: s.source, width, height, seed, center, scale };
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
            ctx.font = '600 ' + Math.min(width / 24, height / 25) * (settings.translationSize ?? 100) / 100 + 'px "Microsoft YaHei UI", sans-serif';
            ctx.shadowColor = '#000';
            ctx.shadowBlur = 5;
            ctx.fillStyle = settings.translationColor ?? '#fff';
            ctx.fillText(translation, width / 2, height * (settings.translationY ?? 95) / 100, width * 0.94);
            ctx.restore();
        }
        lastFrame = { frame, translation };
    }
    return {
        update(value, now) { state = value; received = now; },
        configure,
        render,
    };
}
