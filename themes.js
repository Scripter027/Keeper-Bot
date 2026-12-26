(function () {
  const css = `
    /* === ТЕМА 2: НАУЧНЫЙ / ЛАБОРАТОРИЯ (ГОЛУБОЙ) === */
    body[data-style="scientific"] {
      --bg-deep: #020a0d;
      --bg-glow: #062530;
      --glass: rgba(5, 21, 28, 0.88);
      --glass-dock: rgba(4, 17, 23, 0.94);
      --green: #00f0ff;
      --green-mid: rgba(0, 240, 255, 0.55);
      --green-dim: rgba(0, 240, 255, 0.25);
      --green-faint: rgba(0, 240, 255, 0.1);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      letter-spacing: 0.03em !important;
      background-image:
        linear-gradient(rgba(0, 240, 255, 0.08) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 240, 255, 0.08) 1px, transparent 1px),
        linear-gradient(rgba(0, 240, 255, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 240, 255, 0.03) 1px, transparent 1px) !important;
      background-size: 48px 48px, 48px 48px, 12px 12px, 12px 12px !important;
    }
    body[data-style="scientific"] input,
    body[data-style="scientific"] textarea,
    body[data-style="scientific"] select,
    body[data-style="scientific"] button {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      letter-spacing: 0.03em !important;
    }
    body[data-style="scientific"]::before,
    body[data-style="scientific"]::after { display: none !important; }
    body[data-style="scientific"] .glow-text,
    body[data-style="scientific"] .card-title { animation: none !important; text-shadow: none !important; }
    body[data-style="scientific"] .crt-box,
    body[data-style="scientific"] .hud-top,
    body[data-style="scientific"] .crt-btn {
      outline: none !important;
      border: 1px solid rgba(0, 240, 255, 0.45) !important;
      border-left: 4px solid #00f0ff !important;
      box-shadow: 0 4px 16px rgba(0, 240, 255, 0.08) !important;
    }

    /* === ТЕМА 3: ОФИЦИАЛЬНЫЙ БЛАНК / ДОСЬЕ (БУМАГА И ЧЕРНИЛА) === */
    body[data-style="dossier"] {
      --bg-deep: #efece6;
      --bg-glow: #e4dfd5;
      --glass: #f8f6f1;
      --glass-dock: #e8e4dc;
      --green: #1b4d3e;
      --green-mid: rgba(27, 77, 62, 0.45);
      --green-dim: rgba(27, 77, 62, 0.25);
      --green-faint: rgba(27, 77, 62, 0.08);
      background-color: #efece6 !important;
      background-image: radial-gradient(#d5cfc2 0.8px, transparent 0.8px) !important;
      background-size: 16px 16px !important;
      color: #1c1e21 !important;
      letter-spacing: 0.04em !important;
    }
    body[data-style="dossier"] input,
    body[data-style="dossier"] textarea,
    body[data-style="dossier"] select,
    body[data-style="dossier"] button {
      letter-spacing: 0.04em !important;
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
    body[data-style="dossier"] .hud-header { background: #efece6 !important; }
    body[data-style="dossier"] .crt-box,
    body[data-style="dossier"] .hud-top {
      background: #f9f7f2 !important;
      border: 1.5px solid #2c3034 !important;
      outline: 1px solid #8a8f94 !important;
      outline-offset: -4px;
      box-shadow: 2px 3px 0px rgba(0, 0, 0, 0.14) !important;
    }
    body[data-style="dossier"] .tag-pill,
    body[data-style="dossier"] .ver-tag {
      border: 1.5px solid #1b4d3e !important;
      color: #1b4d3e !important;
      background: transparent !important;
    }
    body[data-style="dossier"] .crt-btn,
    body[data-style="dossier"] .hud-pill,
    body[data-style="dossier"] .hud-icon-btn,
    body[data-style="dossier"] .chip-btn {
      background: #f9f7f2 !important;
      color: #1c1e21 !important;
      border: 1.5px solid #2c3034 !important;
      outline: none !important;
      box-shadow: 1px 2px 0px rgba(0, 0, 0, 0.15) !important;
    }
    body[data-style="dossier"] .send-btn,
    body[data-style="dossier"] .set-on,
    body[data-style="dossier"] .badge-new {
      background: #1b4d3e !important;
      color: #ffffff !important;
    }
    body[data-style="dossier"] .nav-btn { color: #555b61 !important; }
    body[data-style="dossier"] .nav-btn.active {
      color: #1b4d3e !important;
      background: rgba(27, 77, 62, 0.08) !important;
      border-color: #2c3034 !important;
      text-shadow: none !important;
      box-shadow: none !important;
    }
    body[data-style="dossier"] .modal-overlay { background: rgba(25, 25, 22, 0.78) !important; }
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
    body[data-style="dossier"] .user-row {
      background: #f2efe9 !important;
      color: #1c1e21 !important;
      border-color: #8a8f94 !important;
    }

    /* === ТЕМА 4: РЕАКТОР (ЯНТАРНЫЙ ИНДУСТРИАЛЬНЫЙ ЭЛТ) === */
    body[data-style="reactor"] {
      --bg-deep: #0c0802;
      --bg-glow: #291a04;
      --glass: rgba(24, 15, 4, 0.86);
      --glass-dock: rgba(20, 12, 3, 0.92);
      --green: #ffb000;
      --green-mid: rgba(255, 176, 0, 0.55);
      --green-dim: rgba(255, 176, 0, 0.25);
      --green-faint: rgba(255, 176, 0, 0.1);
    }
    body[data-style="reactor"] .crt-box,
    body[data-style="reactor"] .hud-top,
    body[data-style="reactor"] .crt-btn {
      box-shadow: 0 0 12px rgba(255, 176, 0, 0.22), inset 0 0 8px rgba(255, 176, 0, 0.08) !important;
    }
    body[data-style="reactor"] .glow-text {
      text-shadow: 0 0 8px rgba(255, 176, 0, 0.75) !important;
      animation: microDrift 6s infinite !important;
    }
  `;

  const styleEl = document.createElement('style');
  styleEl.id = 'keeper-themes-style';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
})();