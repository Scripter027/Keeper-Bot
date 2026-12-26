(function () {
  const css = `
    /* === ЦВЕТОВЫЕ СХЕМЫ АКЦЕНТА === */
    body[data-theme="amber"] {
      --bg-deep: #0c0802;
      --bg-glow: #291a04;
      --glass: rgba(24, 15, 4, 0.88);
      --glass-dock: rgba(20, 12, 3, 0.94);
      --green: #ffb000;
      --green-mid: rgba(255, 176, 0, 0.55);
      --green-dim: rgba(255, 176, 0, 0.25);
      --green-faint: rgba(255, 176, 0, 0.1);
      --stamp: #b45309;
    }

    body[data-theme="cyan"] {
      --bg-deep: #020a0d;
      --bg-glow: #062530;
      --glass: rgba(5, 21, 28, 0.88);
      --glass-dock: rgba(4, 17, 23, 0.94);
      --green: #00f0ff;
      --green-mid: rgba(0, 240, 255, 0.55);
      --green-dim: rgba(0, 240, 255, 0.25);
      --green-faint: rgba(0, 240, 255, 0.1);
      --stamp: #0369a1;
    }

    body[data-theme="violet"] {
      --bg-deep: #09030d;
      --bg-glow: #220930;
      --glass: rgba(19, 6, 28, 0.88);
      --glass-dock: rgba(15, 5, 22, 0.94);
      --green: #e056fd;
      --green-mid: rgba(224, 86, 253, 0.55);
      --green-dim: rgba(224, 86, 253, 0.25);
      --green-faint: rgba(224, 86, 253, 0.1);
      --stamp: #7e22ce;
    }

    /* === СТИЛЬ 2: НАУЧНЫЙ / ЛАБОРАТОРИЯ === */
    body[data-style="scientific"] {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      letter-spacing: 0.02em !important;
      background-image:
        linear-gradient(var(--green-faint) 1px, transparent 1px),
        linear-gradient(90deg, var(--green-faint) 1px, transparent 1px),
        linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px) !important;
      background-size: 48px 48px, 48px 48px, 12px 12px, 12px 12px !important;
    }
    body[data-style="scientific"]::before,
    body[data-style="scientific"]::after { display: none !important; }
    body[data-style="scientific"] .glow-text,
    body[data-style="scientific"] .card-title { animation: none !important; text-shadow: none !important; }
    body[data-style="scientific"] .crt-box,
    body[data-style="scientific"] .hud-top,
    body[data-style="scientific"] .crt-btn {
      outline: none !important;
      border: 1px solid var(--green-mid) !important;
      border-left: 4px solid var(--green) !important;
      box-shadow: none !important;
    }
    body[data-style="scientific"] .brand-title,
    body[data-style="scientific"] .card-title,
    body[data-style="scientific"] .tag-pill,
    body[data-style="scientific"] .hud-telemetry {
      font-family: ui-monospace, 'Courier New', monospace !important;
    }

    /* === СТИЛЬ 3: ОФИЦИАЛЬНЫЙ БЛАНК / ДОСЬЕ === */
    body[data-style="dossier"] {
      --bg-deep: #efeCE6;
      --bg-glow: #e4dfd5;
      --glass: #f8f6f1;
      --glass-dock: #e8e4dc;
      --green: var(--stamp, #1b4d3e);
      --green-mid: rgba(27, 77, 62, 0.45);
      --green-dim: rgba(27, 77, 62, 0.25);
      --green-faint: rgba(27, 77, 62, 0.08);
      background-color: #efeCE6 !important;
      background-image: radial-gradient(#d5cfc2 0.75px, transparent 0.75px) !important;
      background-size: 16px 16px !important;
      color: #1c1e21 !important;
      font-family: 'Courier Prime', 'Courier New', Georgia, serif !important;
      letter-spacing: 0.01em !important;
    }
    body[data-style="dossier"]::before,
    body[data-style="dossier"]::after { display: none !important; }
    body[data-style="dossier"] .glow-text,
    body[data-style="dossier"] .card-title,
    body[data-style="dossier"] .log-bot {
      animation: none !important;
      text-shadow: none !important;
      color: #111315 !important;
    }
    body[data-style="dossier"] .hud-header {
      background: #efeCE6 !important;
    }
    body[data-style="dossier"] .crt-box,
    body[data-style="dossier"] .hud-top {
      background: #f9f7f2 !important;
      border: 1.5px solid #2c3034 !important;
      outline: 1px solid #8a8f94 !important;
      outline-offset: -4px;
      box-shadow: 2px 3px 0px rgba(0, 0, 0, 0.12) !important;
    }
    body[data-style="dossier"] .tag-pill,
    body[data-style="dossier"] .ver-tag {
      border: 1.5px solid var(--green) !important;
      color: var(--green) !important;
      background: transparent !important;
      font-weight: bold;
    }
    body[data-style="dossier"] .crt-btn,
    body[data-style="dossier"] .hud-pill,
    body[data-style="dossier"] .hud-icon-btn,
    body[data-style="dossier"] .chip-btn {
      background: #f9f7f2 !important;
      color: #1c1e21 !important;
      border: 1.5px solid #2c3034 !important;
      outline: none !important;
      box-shadow: 1px 2px 0px rgba(0,0,0,0.15) !important;
    }
    body[data-style="dossier"] .send-btn,
    body[data-style="dossier"] .set-on,
    body[data-style="dossier"] .badge-new {
      background: var(--green) !important;
      color: #ffffff !important;
    }
    body[data-style="dossier"] .nav-btn { color: #555b61 !important; }
    body[data-style="dossier"] .nav-btn.active {
      color: var(--green) !important;
      background: rgba(0, 0, 0, 0.05) !important;
      border-color: #2c3034 !important;
      text-shadow: none !important;
      box-shadow: none !important;
    }
    body[data-style="dossier"] .modal-overlay { background: rgba(25, 25, 22, 0.75) !important; }
    body[data-style="dossier"] .form-field input,
    body[data-style="dossier"] .form-field textarea,
    body[data-style="dossier"] .form-field select {
      background: #ffffff !important;
      color: #111315 !important;
      border: 1px solid #2c3034 !important;
      color-scheme: light !important;
    }
    body[data-style="dossier"] .set-row,
    body[data-style="dossier"] .style-btn,
    body[data-style="dossier"] .theme-btn,
    body[data-style="dossier"] .user-row {
      background: #f2efe9 !important;
      color: #1c1e21 !important;
      border-color: #8a8f94 !important;
    }

    /* === СТИЛЬ 4: ЧИСТЫЙ МИНИМАЛИЗМ === */
    body[data-style="minimal"] {
      background-color: #0e1116 !important;
      background-image: none !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      letter-spacing: normal !important;
    }
    body[data-style="minimal"]::before,
    body[data-style="minimal"]::after { display: none !important; }
    body[data-style="minimal"] .glow-text,
    body[data-style="minimal"] .card-title,
    body[data-style="minimal"] .log-bot {
      animation: none !important;
      text-shadow: none !important;
      text-transform: none !important;
    }
    body[data-style="minimal"] .hud-header { background: rgba(14, 17, 22, 0.94) !important; }
    body[data-style="minimal"] .crt-box,
    body[data-style="minimal"] .hud-top {
      background: #161b22 !important;
      border: 1px solid #2b323b !important;
      outline: none !important;
      border-radius: 12px !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25) !important;
    }
    body[data-style="minimal"] .crt-btn,
    body[data-style="minimal"] .hud-pill,
    body[data-style="minimal"] .chip-btn,
    body[data-style="minimal"] .send-btn {
      border-radius: 8px !important;
      outline: none !important;
      box-shadow: none !important;
      text-transform: none !important;
    }
    body[data-style="minimal"] .nav-btn { border-radius: 10px !important; text-transform: none !important; }
    body[data-style="minimal"] .nav-btn.active { box-shadow: none !important; text-shadow: none !important; }
  `;

  const styleEl = document.createElement('style');
  styleEl.id = 'keeper-themes-style';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
})();
