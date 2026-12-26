(function () {
  const css = `
    /* Общая привязка свечения и луча к переменным текущей темы */
    @keyframes themeBreath {
      0%, 100% { text-shadow: 0 0 6px var(--green-mid); }
      50% { text-shadow: 0 0 12px var(--green), 0 0 20px var(--green-dim); }
    }

    body[data-style] .glow-text {
      animation: themeBreath 3.5s ease-in-out infinite, microDrift 6s infinite !important;
    }

    body[data-style] .log-bot {
      text-shadow: 0 0 5px var(--green-mid) !important;
    }

    body[data-style] .nav-btn {
      color: var(--green-mid) !important;
    }

    body[data-style] .nav-btn.active {
      color: var(--green) !important;
      background: var(--green-faint) !important;
      border-color: var(--green-mid) !important;
      box-shadow: 0 0 12px var(--green-dim) !important;
      text-shadow: 0 0 6px var(--green) !important;
    }

    body[data-style] .nav-btn.active::before {
      background: var(--green) !important;
      box-shadow: 0 0 8px var(--green) !important;
    }

    body[data-style] .badge-new {
      background: var(--green) !important;
      color: var(--bg-deep) !important;
      box-shadow: 0 0 8px var(--green) !important;
    }

    body[data-style] .status-dot {
      background: var(--green) !important;
      box-shadow: 0 0 10px var(--green) !important;
    }

    body[data-style] .live-bars span {
      background: var(--green) !important;
      box-shadow: 0 0 6px var(--green) !important;
    }

    body[data-style] .roadmap-item.released::before {
      background: var(--green) !important;
      box-shadow: 0 0 10px var(--green) !important;
    }

    body[data-style] .bottom-dock {
      border-top-color: var(--green-mid) !important;
      box-shadow: 0 -4px 20px var(--green-faint) !important;
    }

    /* === ТЕМА 2: РЕАКТОР (ЯНТАРНЫЙ ПРОМЫШЛЕННЫЙ ЭЛТ) === */
    body[data-style="reactor"] {
      --bg-deep: #0b0701;
      --bg-glow: #2b1903;
      --glass: rgba(24, 14, 3, 0.88);
      --glass-dock: rgba(18, 10, 2, 0.94);
      --green: #ffb000;
      --green-mid: rgba(255, 176, 0, 0.58);
      --green-dim: rgba(255, 176, 0, 0.28);
      --green-faint: rgba(255, 176, 0, 0.11);
      background-image:
        radial-gradient(circle at 50% 20%, #2b1903 0%, transparent 72%),
        repeating-linear-gradient(45deg, rgba(255, 176, 0, 0.025) 0px, rgba(255, 176, 0, 0.025) 10px, transparent 10px, transparent 20px) !important;
      background-size: 100% 100%, auto !important;
    }
    body[data-style="reactor"]::after {
      background: linear-gradient(to bottom, transparent, rgba(255, 176, 0, 0.09), transparent) !important;
    }
    body[data-style="reactor"] .hud-header {
      background: linear-gradient(to bottom, rgba(11, 7, 1, 0.95) 70%, transparent) !important;
    }
    body[data-style="reactor"] .crt-box,
    body[data-style="reactor"] .hud-top,
    body[data-style="reactor"] .crt-btn {
      border: 2px solid #ffb000 !important;
      outline: 1px solid rgba(255, 176, 0, 0.45) !important;
      outline-offset: -5px;
      box-shadow: 0 0 14px rgba(255, 176, 0, 0.22), inset 0 0 10px rgba(255, 176, 0, 0.09) !important;
    }
    body[data-style="reactor"] .hud-pill,
    body[data-style="reactor"] .hud-icon-btn,
    body[data-style="reactor"] .chip-btn {
      background: rgba(24, 14, 3, 0.92) !important;
    }
    body[data-style="reactor"] .form-field input,
    body[data-style="reactor"] .form-field textarea,
    body[data-style="reactor"] .form-field select {
      background: #0d0801 !important;
    }

    /* === ТЕМА 3: НАУЧНЫЙ / ЛАБОРАТОРИЯ (ГОЛУБОЙ ГОЛОГРАФИЧЕСКИЙ) === */
    body[data-style="scientific"] {
      --bg-deep: #02090d;
      --bg-glow: #052330;
      --glass: rgba(5, 20, 28, 0.88);
      --glass-dock: rgba(4, 16, 23, 0.94);
      --green: #00f0ff;
      --green-mid: rgba(0, 240, 255, 0.55);
      --green-dim: rgba(0, 240, 255, 0.25);
      --green-faint: rgba(0, 240, 255, 0.1);
      background-image:
        radial-gradient(circle at 50% 15%, #052330 0%, transparent 72%),
        linear-gradient(rgba(0, 240, 255, 0.08) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 240, 255, 0.08) 1px, transparent 1px),
        linear-gradient(rgba(0, 240, 255, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 240, 255, 0.03) 1px, transparent 1px) !important;
      background-size: 100% 100%, 48px 48px, 48px 48px, 12px 12px, 12px 12px !important;
    }
    body[data-style="scientific"],
    body[data-style="scientific"] input,
    body[data-style="scientific"] textarea,
    body[data-style="scientific"] select,
    body[data-style="scientific"] button,
    body[data-style="scientific"] .card-desc {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      letter-spacing: 0.04em !important;
    }
    body[data-style="scientific"] .brand-title,
    body[data-style="scientific"] .card-title,
    body[data-style="scientific"] .tag-pill,
    body[data-style="scientific"] .hud-telemetry {
      font-family: 'Courier New', 'PT Mono', monospace !important;
      letter-spacing: 0.1em !important;
    }
    body[data-style="scientific"]::before {
      background: repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0, 30, 45, 0.32) 3px, rgba(0, 30, 45, 0.32) 4px) !important;
    }
    body[data-style="scientific"]::after {
      background: linear-gradient(to bottom, transparent, rgba(0, 240, 255, 0.09), transparent) !important;
    }
    body[data-style="scientific"] .hud-header {
      background: linear-gradient(to bottom, rgba(2, 9, 13, 0.95) 70%, transparent) !important;
    }
    body[data-style="scientific"] .crt-box,
    body[data-style="scientific"] .hud-top,
    body[data-style="scientific"] .crt-btn {
      outline: none !important;
      border: 1px solid rgba(0, 240, 255, 0.45) !important;
      border-left: 4px solid #00f0ff !important;
      box-shadow: 0 4px 18px rgba(0, 240, 255, 0.12), inset 0 0 10px rgba(0, 240, 255, 0.05) !important;
    }
    body[data-style="scientific"] .hud-pill,
    body[data-style="scientific"] .hud-icon-btn,
    body[data-style="scientific"] .chip-btn {
      background: rgba(5, 20, 28, 0.92) !important;
    }
    body[data-style="scientific"] .form-field input,
    body[data-style="scientific"] .form-field textarea,
    body[data-style="scientific"] .form-field select {
      background: #030e14 !important;
    }

    /* === ТЕМА 4: СИНТЕЗ (НЕОНОВЫЙ КИБЕР-МОДУЛЬ) === */
    body[data-style="synth"] {
      --bg-deep: #090312;
      --bg-glow: #24093d;
      --glass: rgba(20, 7, 36, 0.86);
      --glass-dock: rgba(15, 5, 28, 0.94);
      --green: #e056fd;
      --green-mid: rgba(224, 86, 253, 0.58);
      --green-dim: rgba(224, 86, 253, 0.28);
      --green-faint: rgba(224, 86, 253, 0.12);
      background-image:
        radial-gradient(circle at 50% 15%, #24093d 0%, transparent 72%),
        linear-gradient(rgba(224, 86, 253, 0.05) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 240, 255, 0.04) 1px, transparent 1px) !important;
      background-size: 100% 100%, 30px 30px, 30px 30px !important;
    }
    body[data-style="synth"]::before {
      background: repeating-linear-gradient(to bottom, transparent 0px, transparent 1.5px, rgba(18, 4, 30, 0.36) 2px, rgba(18, 4, 30, 0.36) 3px) !important;
    }
    body[data-style="synth"]::after {
      background: linear-gradient(to bottom, transparent, rgba(224, 86, 253, 0.1), transparent) !important;
    }
    body[data-style="synth"] .hud-header {
      background: linear-gradient(to bottom, rgba(9, 3, 18, 0.95) 70%, transparent) !important;
    }
    body[data-style="synth"] .crt-box,
    body[data-style="synth"] .hud-top,
    body[data-style="synth"] .crt-btn {
      border: 1px solid #e056fd !important;
      outline: none !important;
      border-radius: 8px !important;
      box-shadow: 0 0 15px rgba(224, 86, 253, 0.25), inset 0 0 10px rgba(224, 86, 253, 0.08) !important;
    }
    body[data-style="synth"] .hud-pill,
    body[data-style="synth"] .chip-btn,
    body[data-style="synth"] .send-btn {
      border-radius: 6px !important;
      background: rgba(20, 7, 36, 0.92) !important;
    }
    body[data-style="synth"] .send-btn {
      background: #e056fd !important;
    }
    body[data-style="synth"] .form-field input,
    body[data-style="synth"] .form-field textarea,
    body[data-style="synth"] .form-field select {
      background: #0d0418 !important;
      border-radius: 6px !important;
    }

    /* === ТЕМА 5: ТРЕВОГА (АВАРИЙНЫЙ ПРОТОКОЛ БУНКЕРА) === */
    body[data-style="alert"] {
      --bg-deep: #0d0202;
      --bg-glow: #2b0606;
      --glass: rgba(26, 4, 4, 0.88);
      --glass-dock: rgba(20, 3, 3, 0.94);
      --green: #ff3b3b;
      --green-mid: rgba(255, 59, 59, 0.58);
      --green-dim: rgba(255, 59, 59, 0.28);
      --green-faint: rgba(255, 59, 59, 0.12);
      background-image:
        radial-gradient(circle at 50% 20%, #2b0606 0%, transparent 72%),
        linear-gradient(rgba(255, 59, 59, 0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 59, 59, 0.04) 1px, transparent 1px) !important;
    }
    body[data-style="alert"]::before {
      background: repeating-linear-gradient(to bottom, transparent 0px, transparent 1.5px, rgba(25, 0, 0, 0.38) 2px, rgba(25, 0, 0, 0.38) 3px) !important;
    }
    body[data-style="alert"]::after {
      background: linear-gradient(to bottom, transparent, rgba(255, 59, 59, 0.11), transparent) !important;
    }
    body[data-style="alert"] .hud-header {
      background: linear-gradient(to bottom, rgba(13, 2, 2, 0.95) 70%, transparent) !important;
    }
    body[data-style="alert"] .crt-box,
    body[data-style="alert"] .hud-top,
    body[data-style="alert"] .crt-btn {
      border: 1px solid #ff3b3b !important;
      outline: 1px dashed rgba(255, 59, 59, 0.55) !important;
      outline-offset: -3px;
      box-shadow: 0 0 14px rgba(255, 59, 59, 0.26), inset 0 0 9px rgba(255, 59, 59, 0.1) !important;
    }
    body[data-style="alert"] .hud-pill,
    body[data-style="alert"] .hud-icon-btn,
    body[data-style="alert"] .chip-btn {
      background: rgba(26, 4, 4, 0.92) !important;
    }
    body[data-style="alert"] .form-field input,
    body[data-style="alert"] .form-field textarea,
    body[data-style="alert"] .form-field select {
      background: #120202 !important;
    }

    /* === ТЕМА 6: АРХИВ / БЛАНК (БУМАГА И МИКРОФИША) === */
    body[data-style="dossier"] {
      --bg-deep: #ece6da;
      --bg-glow: #dfd7c6;
      --glass: #f7f4ec;
      --glass-dock: #e4ddd0;
      --green: #1b4d3e;
      --green-mid: rgba(27, 77, 62, 0.55);
      --green-dim: rgba(27, 77, 62, 0.28);
      --green-faint: rgba(27, 77, 62, 0.09);
      background-color: #ece6da !important;
      background-image: radial-gradient(#cfc6b4 0.85px, transparent 0.85px) !important;
      background-size: 16px 16px !important;
      color: #191c1a !important;
    }
    body[data-style="dossier"]::before {
      background: repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(27, 77, 62, 0.05) 3px, rgba(27, 77, 62, 0.05) 4px) !important;
    }
    body[data-style="dossier"]::after {
      background: linear-gradient(to bottom, transparent, rgba(27, 77, 62, 0.08), transparent) !important;
    }
    body[data-style="dossier"] .glow-text,
    body[data-style="dossier"] .card-title,
    body[data-style="dossier"] .log-bot {
      text-shadow: none !important;
      color: #111412 !important;
    }
    body[data-style="dossier"] .hud-header {
      background: linear-gradient(to bottom, #ece6da 75%, transparent) !important;
    }
    body[data-style="dossier"] .crt-box,
    body[data-style="dossier"] .hud-top {
      background: #f9f6ef !important;
      border: 1.5px solid #232825 !important;
      outline: 1px solid #7d8580 !important;
      outline-offset: -4px;
      box-shadow: 2px 3px 0px rgba(27, 77, 62, 0.18) !important;
    }
    body[data-style="dossier"] .tag-pill,
    body[data-style="dossier"] .ver-tag {
      border: 1.5px solid #1b4d3e !important;
      color: #1b4d3e !important;
      background: rgba(27, 77, 62, 0.06) !important;
    }
    body[data-style="dossier"] .crt-btn,
    body[data-style="dossier"] .hud-pill,
    body[data-style="dossier"] .hud-icon-btn,
    body[data-style="dossier"] .chip-btn {
      background: #f9f6ef !important;
      color: #191c1a !important;
      border: 1.5px solid #232825 !important;
      outline: none !important;
      box-shadow: 1px 2px 0px rgba(27, 77, 62, 0.2) !important;
    }
    body[data-style="dossier"] .send-btn,
    body[data-style="dossier"] .set-on,
    body[data-style="dossier"] .badge-new {
      background: #1b4d3e !important;
      color: #f9f6ef !important;
      box-shadow: none !important;
    }
    body[data-style="dossier"] .nav-btn { color: #525955 !important; }
    body[data-style="dossier"] .nav-btn.active {
      color: #1b4d3e !important;
      background: rgba(27, 77, 62, 0.1) !important;
      border-color: #232825 !important;
      text-shadow: none !important;
      box-shadow: none !important;
    }
    body[data-style="dossier"] .modal-overlay { background: rgba(20, 24, 21, 0.78) !important; }
    body[data-style="dossier"] .form-field input,
    body[data-style="dossier"] .form-field textarea,
    body[data-style="dossier"] .form-field select {
      background: #ffffff !important;
      color: #111412 !important;
      border: 1.5px solid #232825 !important;
      color-scheme: light !important;
    }
    body[data-style="dossier"] .set-row,
    body[data-style="dossier"] .style-btn,
    body[data-style="dossier"] .user-row {
      background: #f1ece1 !important;
      color: #191c1a !important;
      border-color: #7d8580 !important;
    }
  `;

  const styleEl = document.createElement('style');
  styleEl.id = 'keeper-themes-style';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
})();