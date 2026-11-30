/* Три звука действий для кнопок первого экрана: Telegram, CV и презентация.
   Короткие пресеты синтезируются на месте, как в библиотеке Cabra Sound
   (bencho.dev/sounds): те же ноты, огибающие и фильтры, без аудиофайлов.
   Один звук на клик: элементы с этими id обрабатываются в main.js до общего
   обработчика ссылок и получают event.uiSoundHandled. */
(() => {
  'use strict';

  // hz — частота, to — куда глиссандо, ms — длительность, atk — атака,
  // at — задержка старта, gain — громкость, wave — форма волны,
  // cut — срез фильтра, noise — тип фильтра для шумового слоя, q — добротность,
  // lin — линейная атака вместо экспоненциальной.
  const RECIPES = {
    landed: [
      { hz: 330, to: 620, ms: 120, gain: 0.018, wave: 'triangle', cut: 1400, atk: 30 },
      { hz: 784, ms: 120, gain: 0.04, wave: 'sine', cut: 2600, atk: 4, at: 70 },
      { hz: 1047, ms: 130, gain: 0.04, wave: 'sine', cut: 2800, atk: 4, at: 140 },
      { hz: 1319, ms: 520, gain: 0.044, wave: 'sine', cut: 3000, atk: 5, at: 210 },
      { hz: 2638, ms: 320, gain: 0.007, wave: 'sine', atk: 8, at: 215 }
    ],
    till: [
      { hz: 45, to: 32, ms: 135, gain: 0.05, atk: 70, lin: true },
      { hz: 3200, ms: 110, gain: 0.04, noise: 'bandpass', q: 0.6, at: 50, atk: 25, lin: true },
      { hz: 5000, ms: 600, gain: 0.012, noise: 'bandpass', q: 2, at: 100, atk: 10 },
      { hz: 5300, ms: 1000, gain: 0.011, at: 95, atk: 4 },
      { hz: 5478, ms: 750, gain: 0.0084, at: 95, atk: 4 },
      { hz: 4160, ms: 1500, gain: 0.0096, at: 115, atk: 4 },
      { hz: 4370, ms: 1400, gain: 0.009, at: 115, atk: 4 },
      { hz: 3735, ms: 1200, gain: 0.0048, at: 300, atk: 40 },
      { hz: 3095, ms: 1200, gain: 0.0042, at: 400, atk: 40 }
    ],
    perk: [
      { hz: 330, ms: 360, gain: 0.053, wave: 'sine', cut: 560, atk: 90 }
    ]
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let context = null;
  let noiseBuffer = null;

  function ensureContext() {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try { context = new AudioCtor(); } catch (error) { return null; }
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
      } catch (error) {}
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  // Белый шум: на нём строятся воздушные слои в till.
  function noise(ctx) {
    if (noiseBuffer) return noiseBuffer;
    noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
  }

  function play(id) {
    // Общее правило сайта: при prefers-reduced-motion интерфейс не звучит.
    if (reduced.matches) return;
    const notes = RECIPES[id];
    if (!notes) return;
    const ctx = ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const start = ctx.currentTime;
    for (const note of notes) {
      const at = start + (note.at || 0) / 1000;
      const end = at + note.ms / 1000;
      const glideEnd = note.glide ? at + note.glide / 1000 : end;

      let source;
      let tail;
      if (note.noise) {
        source = ctx.createBufferSource();
        source.buffer = noise(ctx);
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = note.noise;
        filter.frequency.setValueAtTime(note.hz, at);
        if (note.to) filter.frequency.exponentialRampToValueAtTime(note.to, glideEnd);
        if (note.q !== undefined) filter.Q.value = note.q;
        source.connect(filter);
        tail = filter;
      } else {
        source = ctx.createOscillator();
        source.type = note.wave || 'sine';
        source.frequency.setValueAtTime(note.hz, at);
        if (note.to) source.frequency.exponentialRampToValueAtTime(note.to, glideEnd);
        tail = source;
      }

      const envelope = ctx.createGain();
      const attack = Math.min((note.atk || 4) / 1000, (note.ms / 1000) * 0.6);
      envelope.gain.setValueAtTime(0.0001, at);
      if (note.lin) envelope.gain.linearRampToValueAtTime(note.gain || 0.05, at + attack);
      else envelope.gain.exponentialRampToValueAtTime(note.gain || 0.05, at + attack);
      envelope.gain.exponentialRampToValueAtTime(0.0001, end);

      let output = tail;
      if (note.cut) {
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = note.cut;
        tail.connect(lowpass);
        output = lowpass;
      }
      output.connect(envelope).connect(ctx.destination);

      if (note.noise) source.start(at, Math.random() * 1.5);
      else source.start(at);
      source.stop(end + 0.02);
    }
  }

  // iOS разрешает звук только после жеста: прогреваем контекст на первом касании.
  const warm = () => { ensureContext(); window.removeEventListener('pointerdown', warm, true); };
  window.addEventListener('pointerdown', warm, true);

  window.actionSounds = { play };
})();
