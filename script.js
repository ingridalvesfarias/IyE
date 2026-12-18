(() => {
    'use strict';

    document.documentElement.classList.add('js');

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ==========================================================
       CONFIGURAÇÕES — edite aqui
       ========================================================== */
    // Data e hora da cerimônia (Fortaleza, UTC-3)
    const EVENTO = new Date('2027-04-18T16:00:00-03:00').getTime();

    // WhatsApp para "Confirmar presença" (DDI + DDD + número, só dígitos)
    const WHATSAPP = '558591816432';
    const MENSAGEM = 'Olá! Confirmo minha presença no casamento de Isaac e Emily 🤍';

    /* ==========================================================
       1. BOTÃO "CONFIRMAR PRESENÇA"
       ========================================================== */
    $('#btn-rsvp').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(MENSAGEM)}`;

    /* ==========================================================
       2. CONTAGEM REGRESSIVA EM TEMPO REAL
       ========================================================== */
    const els = {
        dias: $('#cd-dias'),
        horas: $('#cd-horas'),
        min: $('#cd-min'),
        seg: $('#cd-seg'),
    };
    const pad2 = (n) => String(n).padStart(2, '0');
    const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

    let timer = null;

    function tick() {
        const diff = Math.max(0, EVENTO - Date.now());
        const total = Math.floor(diff / 1000);

        setText(els.dias, String(Math.floor(total / 86400)));
        setText(els.horas, pad2(Math.floor((total % 86400) / 3600)));
        setText(els.min, pad2(Math.floor((total % 3600) / 60)));
        setText(els.seg, pad2(total % 60));

        if (diff === 0 && timer) { clearInterval(timer); timer = null; }
    }

    tick();
    timer = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

    /* ==========================================================
       3. PLAYER DE MÚSICA (YouTube apenas áudio)
       ========================================================== */
    const YT_VIDEO_ID = 'woqxAEPzONs';
    const bPlay = $('#p-play');
    const bPrev = $('#p-prev');
    const bNext = $('#p-next');
    const bLoop = $('#p-loop');
    const bLike = $('#p-like');
    const bar = $('#p-bar');
    const fill = $('#p-fill');
    const dot = $('#p-dot');

    let ytPlayer = null;
    let ytReady = false;
    let pendingPlay = false;
    let isLooping = true;
    let progressTimer = null;

    const atualizarProgresso = () => {
        if (!ytReady || !ytPlayer || typeof ytPlayer.getDuration !== 'function') return;
        const dur = ytPlayer.getDuration() || 0;
        if (!dur) return;
        const cur = ytPlayer.getCurrentTime() || 0;
        const pct = Math.min(100, Math.max(0, (cur / dur) * 100));
        fill.style.width = pct + '%';
        dot.style.left = pct + '%';
    };

    const iniciarProgresso = () => {
        if (progressTimer) return;
        progressTimer = setInterval(atualizarProgresso, 250);
    };

    const pararProgresso = () => {
        if (!progressTimer) return;
        clearInterval(progressTimer);
        progressTimer = null;
    };

    const criarPlayerYouTube = () => {
        if (ytPlayer || !window.YT || !window.YT.Player) return;

        const playerVars = {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
        };
        if (window.location.protocol.startsWith('http')) {
            playerVars.origin = window.location.origin;
        }

        ytPlayer = new window.YT.Player('yt-audio', {
            width: '200',
            height: '200',
            videoId: YT_VIDEO_ID,
            playerVars,
            events: {
                onReady: (e) => {
                    ytReady = true;
                    const iframe = e.target.getIframe();
                    if (iframe) iframe.setAttribute('tabindex', '-1');
                    if (pendingPlay) {
                        pendingPlay = false;
                        e.target.unMute();
                        e.target.setVolume(100);
                        e.target.playVideo();
                    }
                },
                onStateChange: (e) => {
                    const state = e.data;
                    const YTState = window.YT.PlayerState;
                    if (state === YTState.PLAYING) {
                        bPlay.classList.add('is-playing');
                        atualizarProgresso();
                        iniciarProgresso();
                    } else if (state === YTState.PAUSED) {
                        bPlay.classList.remove('is-playing');
                        pararProgresso();
                        atualizarProgresso();
                    } else if (state === YTState.ENDED) {
                        if (isLooping) {
                            e.target.seekTo(0, true);
                            e.target.playVideo();
                        } else {
                            bPlay.classList.remove('is-playing');
                            pararProgresso();
                            fill.style.width = '0%';
                            dot.style.left = '0%';
                        }
                    }
                },
            },
        });
    };

    const prevYTReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
        if (typeof prevYTReady === 'function') prevYTReady();
        criarPlayerYouTube();
    };

    if (window.YT && window.YT.Player) {
        criarPlayerYouTube();
    } else {
        const ytScript = document.createElement('script');
        ytScript.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(ytScript);
    }

    const tocar = () => {
        if (!ytReady || !ytPlayer) {
            pendingPlay = true;
            return;
        }
        pendingPlay = false;
        ytPlayer.unMute();
        ytPlayer.setVolume(100);
        ytPlayer.playVideo();
    };

    const pausar = () => {
        pendingPlay = false;
        if (ytReady && ytPlayer) ytPlayer.pauseVideo();
    };

    bPlay.addEventListener('click', () => {
        if (!ytReady || !ytPlayer) {
            pendingPlay = !pendingPlay;
            return;
        }
        const state = ytPlayer.getPlayerState();
        const YTState = window.YT.PlayerState;
        if (state === YTState.PLAYING || state === YTState.BUFFERING) {
            pausar();
        } else {
            tocar();
        }
    });

    bPrev.addEventListener('click', () => {
        if (!ytReady || !ytPlayer) return;
        const cur = ytPlayer.getCurrentTime() || 0;
        ytPlayer.seekTo(Math.max(0, cur - 10), true);
        atualizarProgresso();
    });

    bNext.addEventListener('click', () => {
        if (!ytReady || !ytPlayer) return;
        const dur = ytPlayer.getDuration() || 0;
        if (!dur) return;
        const cur = ytPlayer.getCurrentTime() || 0;
        ytPlayer.seekTo(Math.min(dur - 0.5, cur + 10), true);
        atualizarProgresso();
    });

    bLoop.addEventListener('click', () => {
        isLooping = !isLooping;
        bLoop.classList.toggle('is-on', isLooping);
        bLoop.setAttribute('aria-pressed', String(isLooping));
    });

    bLike.addEventListener('click', () => {
        const on = bLike.getAttribute('aria-pressed') !== 'true';
        bLike.setAttribute('aria-pressed', String(on));
    });

    bar.addEventListener('click', (e) => {
        if (!ytReady || !ytPlayer) return;
        const dur = ytPlayer.getDuration() || 0;
        if (!dur) return;
        const r = bar.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        ytPlayer.seekTo(ratio * dur, true);
        atualizarProgresso();
    });

    /* ==========================================================
       4. ANIMAÇÃO DE ENTRADA AO ROLAR
       ========================================================== */
    function iniciarReveal() {
        const itens = $$('.reveal');

        if (!('IntersectionObserver' in window)) {
            itens.forEach((el) => el.classList.add('is-visible'));
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });

        itens.forEach((el) => observer.observe(el));
    }

    /* ==========================================================
       5. CARTA: toque para abrir
       ========================================================== */
    const intro = $('#intro');
    const envelope = $('#envelope');
    const convite = $('#convite');
    let aberto = false;

    function mostrarConvite() {
        convite.removeAttribute('inert');
        convite.classList.add('is-ready');
        document.body.classList.remove('locked');
        window.scrollTo(0, 0);
        intro.classList.add('is-leaving');
        iniciarReveal();

        setTimeout(() => { intro.hidden = true; }, reduceMotion ? 50 : 1100);
    }

    function abrirCarta() {
        if (aberto) return;
        aberto = true;

        tocar(); // o toque do usuário libera o áudio no celular

        envelope.classList.add('is-open');
        intro.classList.add('is-opening');

        // tempo para: selo some → aba abre → carta sobe → zoom para o convite
        setTimeout(mostrarConvite, reduceMotion ? 150 : 2900);
    }

    envelope.addEventListener('click', abrirCarta);
})();