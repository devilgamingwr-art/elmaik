/* المايك — محرك الصوت
   كل المؤثرات بتتولد في المتصفح بالـ Web Audio API (مفيش ملفات صوت).
   الكلام الإنجليزي بالـ speechSynthesis، ومعه بديل مكتوب لو الجهاز مش فيه صوت.
*/
(function () {
  'use strict';

  var LOG = (window.__maikLog = window.__maikLog || []);
  function log(type, name) {
    LOG.push({ t: Date.now(), type: type, name: name });
    if (LOG.length > 500) LOG.shift();
  }

  /* ================= المؤثرات ================= */

  var SFX = {
    ctx: null,
    master: null,
    muted: false,
    unlocked: false,
    vol: 1.6,   /* مستوى الصوت العام للمؤثرات */

    init: function () {
      if (this.ctx) return this.ctx;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { log('sfx', 'unsupported'); return null; }
      try { this.ctx = new AC(); } catch (e) { log('sfx', 'blocked'); return null; }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);
      return this.ctx;
    },

    unlock: function () {
      var c = this.init();
      if (c && c.state === 'suspended' && c.resume) c.resume();
      this.unlocked = true;
      return !!c;
    },

    setMuted: function (m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.02);
      }
    },

    /* نغمة واحدة */
    note: function (freq, at, dur, gain, type, glideTo) {
      var c = this.ctx;
      if (!c || this.muted) return;
      var t0 = c.currentTime + at;
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(gain * this.vol, 0.0002), t0 + Math.min(0.03, dur * 0.35));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    },

    /* نغمة مفلترة (تستخدم للصوت الهادي) */
    soft: function (freq, at, dur, gain, cutoff, glideTo) {
      var c = this.ctx;
      if (!c || this.muted) return;
      var t0 = c.currentTime + at;
      var osc = c.createOscillator();
      var g = c.createGain();
      var f = c.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
      f.type = 'lowpass';
      f.frequency.value = cutoff || 700;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain * this.vol, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(f); f.connect(g); g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    },

    /* همسة نويز للتنقل والتقديم */
    swish: function (at, dur, gain, f1, f2) {
      var c = this.ctx;
      if (!c || this.muted) return;
      var t0 = c.currentTime + at;
      var len = Math.max(1, Math.floor(c.sampleRate * dur));
      var buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = c.createBufferSource();
      src.buffer = buf;
      var bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(f1 || 1600, t0);
      bp.frequency.exponentialRampToValueAtTime(f2 || 500, t0 + dur);
      var g = c.createGain();
      g.gain.setValueAtTime((gain || 0.05) * this.vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(t0);
    },

    play: function (name, opt) {
      opt = opt || {};
      if (!this.init() || this.muted) { log('sfx', name + ':muted'); return; }
      log('sfx', name);
      switch (name) {
        case 'tap':
          this.note(600, 0, 0.07, 0.05, 'triangle');
          break;

        case 'correct':
          this.note(659.25, 0, 0.24, 0.09, 'triangle');
          this.note(830.61, 0.075, 0.26, 0.08, 'triangle');
          this.note(987.77, 0.15, 0.34, 0.07, 'triangle');
          this.note(1975.5, 0.15, 0.4, 0.015, 'sine');
          break;

        case 'wrong':
          /* هادي ومش قاسي: نغمتين واطية بفيلتر */
          this.soft(246.94, 0, 0.28, 0.075, 700);
          this.soft(207.65, 0.14, 0.42, 0.065, 600);
          break;

        case 'combo': {
          var step = Math.min(opt.combo || 2, 7);
          var base = 659.25 * Math.pow(2, (step - 2) * 1 / 12);
          this.note(base, 0, 0.12, 0.06, 'triangle');
          this.note(base * 1.25, 0.055, 0.12, 0.055, 'triangle');
          this.note(base * 1.5, 0.11, 0.16, 0.05, 'triangle');
          break;
        }

        case 'end':
          this.note(523.25, 0, 1.1, 0.06, 'sine');
          this.note(659.25, 0.02, 1.1, 0.05, 'sine');
          this.note(783.99, 0.04, 1.2, 0.045, 'sine');
          this.swish(0, 0.5, 0.02, 900, 2400);
          break;

        case 'best':
          this.note(523.25, 0, 0.16, 0.075, 'triangle');
          this.note(659.25, 0.09, 0.16, 0.075, 'triangle');
          this.note(783.99, 0.18, 0.18, 0.075, 'triangle');
          this.note(1046.5, 0.27, 0.42, 0.07, 'triangle');
          this.note(1567.98, 0.3, 0.5, 0.02, 'sine');
          this.swish(0.27, 0.6, 0.03, 1200, 3200);
          break;

        case 'timeup':
          this.soft(329.63, 0, 0.3, 0.07, 520);
          this.soft(261.63, 0.2, 0.6, 0.06, 480);
          break;

        case 'tick':
          this.note(1046.5, 0, 0.035, 0.03, 'triangle');
          break;

        case 'replay':
          this.swish(0, 0.14, 0.05, 2200, 700);
          break;

        case 'slow':
          this.swish(0, 0.3, 0.045, 1600, 400);
          break;

        case 'start':
          this.note(392, 0, 0.18, 0.06, 'sine', 587.33);
          this.note(783.99, 0.1, 0.24, 0.05, 'triangle');
          break;

        case 'flip':
          this.note(880, 0, 0.08, 0.04, 'sine', 1200);
          break;
      }
    }
  };

  /* ================= الكلام الإنجليزي ================= */

  var SP = {
    supported: !!(window.speechSynthesis && window.SpeechSynthesisUtterance),
    voice: null,
    broken: false,
    failures: 0,
    pending: null,
    lastError: '',
    initDone: false,
    _cbs: [],

    init: function (cb) {
      var self = this;
      if (cb) this._cbs.push(cb);
      if (this.initDone) { this._flush(); return; }
      if (this._started) return;
      this._started = true;

      if (!this.supported) { this.broken = true; this.lastError = 'no-api'; this._finish(); return; }
      this.voice = this.pick();
      if (this.voice) { this._finish(); return; }
      /* بعض المتصفحات بتحمّل الأصوات بعد شوية */
      try {
        window.speechSynthesis.onvoiceschanged = function () { self.voice = self.pick(); if (self.voice) self._finish(); };
      } catch (e) {}
      setTimeout(function () { self.voice = self.pick(); self._finish(); }, 1400);
    },

    _finish: function () {
      if (this.initDone) return;
      this.initDone = true;
      this._flush();
    },

    _flush: function () {
      var cbs = this._cbs || [];
      this._cbs = [];
      cbs.forEach(function (f) { try { f(); } catch (e) {} });
    },

    /* بترجع Promise<boolean>: هل فيه صوت جاهز */
    whenReady: function () {
      var self = this;
      if (this.ready()) return Promise.resolve(true);
      if (!this.supported || this.broken) return Promise.resolve(false);
      return new Promise(function (resolve) {
        var done = false;
        self.init(function () { if (!done) { done = true; resolve(self.ready()); } });
        setTimeout(function () { if (!done) { done = true; resolve(self.ready()); } }, 1800);
      });
    },

    pick: function () {
      if (!this.supported) return null;
      var vs = [];
      try { vs = window.speechSynthesis.getVoices() || []; } catch (e) { vs = []; }
      if (!vs.length) return null;
      var en = vs.filter(function (v) { return /^en[-_]/i.test(v.lang || ''); });
      if (!en.length) return null;
      en.sort(function (a, b) {
        function score(v) {
          var s = 0;
          if (/en-GB/i.test(v.lang)) s += 3;
          if (/en-US/i.test(v.lang)) s += 2;
          if (v.localService) s += 2;
          if (/female|samantha|karen|serena|zira|hazel|google uk english female|google us english/i.test(v.name || '')) s += 1;
          if (/compact|eloquence/i.test(v.name || '')) s -= 2;
          return s;
        }
        return score(b) - score(a);
      });
      return en[0];
    },

    ready: function () { return this.supported && !this.broken && !!this.voice; },

    /* بترجع Promise<boolean>: true لو الصوت اتشغل فعلاً */
    speak: function (text, rate) {
      var self = this;
      if (!this.supported) { log('speech', 'unsupported'); return Promise.resolve(false); }
      if (this.broken) { log('speech', 'broken'); return Promise.resolve(false); }
      return new Promise(function (resolve) {
        var settled = false;
        var started = false;
        var u;
        try { window.speechSynthesis.cancel(); } catch (e) {}
        try {
          u = new window.SpeechSynthesisUtterance(text);
        } catch (e) {
          self.fail('ctor'); settle(false); return;
        }
        u.lang = self.voice ? self.voice.lang : 'en-GB';
        if (self.voice) u.voice = self.voice;
        u.rate = rate || 1;
        u.pitch = 1;
        u.volume = 1;

        function settle(v) {
          if (settled) return;
          settled = true;
          clearTimeout(guard);
          resolve(v);
        }
        function fail(reason) {
          self.failures++;
          self.lastError = reason;
          log('speech', 'fail:' + reason);
          if (self.failures >= 2) self.broken = true;
        }

        u.onstart = function () { started = true; log('speech', 'start'); };
        u.onend = function () { log('speech', 'end'); if (!started) fail('no-start'); settle(true); };
        u.onerror = function (ev) { fail((ev && ev.error) || 'error'); settle(false); };

        var guard = setTimeout(function () {
          if (!started) { fail('timeout'); settle(false); }
          else { settle(true); }
        }, 2600);

        try {
          self.pending = u;
          window.speechSynthesis.speak(u);
          log('speech', 'queued:' + text.slice(0, 24));
        } catch (e) {
          fail('throw');
          settle(false);
        }
      });
    },

    stop: function () {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  };

  window.MAIK_SFX = SFX;
  window.MAIK_SPEECH = SP;
})();
