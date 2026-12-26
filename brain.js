window.KeeperBrain = (function () {
  let context = null; // { type: 'game'|'news'|'roadmap', item: obj }

  const STOP_WORDS = new Set([
    'что', 'как', 'где', 'когда', 'почему', 'зачем', 'какие', 'какая', 'какой',
    'про', 'для', 'или', 'это', 'мне', 'расскажи', 'покажи', 'дай', 'есть', 'о', 'об', 'в', 'на'
  ]);

  function stem(w) {
    if (w.length <= 4) return w;
    return w.replace(/(ами|ями|ого|ему|ыми|ими|иях|ах|ях|ов|ев|ей|ом|ем|ам|ям|ой|ую|юю|ое|ее|ие|ые|а|я|о|е|у|ю|ы|и|ь)$/, '');
  }

  function dist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[a.length][b.length];
  }

  function matchWord(qWord, text) {
    const tLow = text.toLowerCase();
    const qStem = stem(qWord);
    if (tLow.includes(qWord) || (qStem.length >= 3 && tLow.includes(qStem))) return true;
    if (qWord.length >= 5) {
      const words = tLow.split(/[^а-яa-z0-9]+/i).filter(x => x.length >= 4);
      for (const w of words) {
        if (dist(qWord, w) <= 1 || dist(qStem, stem(w)) <= 1) return true;
      }
    }
    return false;
  }

  function process(raw, env) {
    const q = raw.toLowerCase().trim();
    const tokens = q.split(/[^а-яa-z0-9]+/i).filter(w => w.length >= 2 && !STOP_WORDS.has(w));
    const games = (env.cache.games || []).filter(x => !x.is_draft);
    const news = (env.cache.news || []).filter(x => !x.is_draft);
    const road = (env.cache.roadmap || []).filter(x => !x.is_draft);

    // 1. Очистка экрана
    if (/^(очист|clear|cls|сброс)/i.test(q)) {
      return { clear: true };
    }

    // 2. Приветствие
    if (/^(привет|хай|здравствуй|ку|здарова|hello|hi)\b/i.test(q)) {
      const name = env.userName || 'Оператор';
      return {
        text: `Привет, ${name}! Нейро-модуль ${env.studio.title} активен.\nВ архиве: ${games.length} игр, ${news.length} новостей, ${road.length} этапов Дороги.\nСпроси о любом проекте или нажми кнопку ниже.`
      };
    }

    // 3. Контекстные уточнения по прошлому ответу
    if (context) {
      if (/(ссылк|откр|играт|запуст|скачат)/i.test(q) && context.type === 'game') {
        const g = context.item;
        if (g.url) {
          env.openGame(g.url);
          return {
            text: `Запускаю «${g.title}»...`,
            buttons: [{ label: '[ОТКРЫТЬ ЕЩЁ РАЗ]', onClick: () => env.openGame(g.url) }]
          };
        }
        return { text: `У проекта «${g.title}» пока нет прямой ссылки. Текущий статус: ${g.status}.` };
      }

      if (/(подробн|читат|дальше|текст|полност)/i.test(q) && context.type === 'news') {
        env.openNews(context.item.id);
        return { text: `Открываю полную статью «${context.item.title}»...` };
      }

      if (/(когда|дата|релиз|статус|готов)/i.test(q) && context.type === 'game') {
        const g = context.item;
        const relatedRoad = road.find(r => matchWord(g.title.toLowerCase().split(' ')[0], r.title));
        const extra = relatedRoad ? `\nЭтап в Дороге: ${relatedRoad.phase} (${relatedRoad.is_released ? 'Уже вышел' : 'В разработке'}).` : '';
        return { text: `Статус «${g.title}»: ${g.status}.${extra}` };
      }
    }

    // 4. Справка
    if (/^(помощ|памощ|help|\?|команд|умееш)/i.test(q)) {
      return {
        text: 'ЧТО Я ПОНИМАЮ:\n• Названия игр и новостей (даже с опечатками)\n• «Когда выйдет [название]» — статус и сроки\n• «Что нового» — последние новости\n• «Во что поиграть» — весь каталог игр\n• «Открой» / «Подробнее» — продолжение темы'
      };
    }

    // 5. Профиль и диагностика
    if (/(скан|статус|кто я|профил|id|диагностик)/i.test(q)) {
      return {
        text: `[ТЕЛЕМЕТРИЯ KEEPER OS]\nДоступ: ${env.isAdmin ? 'АДМИНИСТРАТОР' : 'ИГРОК'}\nID: ${env.userId}\nБаза: ${games.length} игр // ${news.length} постов // ${road.length} этапов.`
      };
    }

    // 6. О студии
    if (/(студи|создал|разработчик|автор|соцсет|канал|контакт)/i.test(q) && tokens.length <= 3) {
      return {
        text: `[${env.studio.title}]\n${env.studio.desc}`,
        buttons: [{ label: '[КАРТОЧКА СТУДИИ]', onClick: env.openStudio }]
      };
    }

    // 7. Команды из админки (с проверкой опечаток)
    for (const cmd of (env.cache.commands || [])) {
      const kw = cmd.keyword.toLowerCase();
      if (q.includes(kw) || tokens.some(t => matchWord(t, kw))) {
        return { text: cmd.response };
      }
    }

    // 8. Умный поиск по играм, новостям и Дороге
    let hits = [];
    games.forEach(g => {
      let score = 0;
      tokens.forEach(t => {
        if (matchWord(t, g.title)) score += 6;
        else if (matchWord(t, g.description + ' ' + g.status)) score += 2;
      });
      if (score > 0) hits.push({ score, type: 'game', item: g });
    });

    news.forEach(n => {
      let score = 0;
      tokens.forEach(t => {
        if (matchWord(t, n.title + ' ' + n.tag)) score += 5;
        else if (matchWord(t, n.summary + ' ' + n.content)) score += 2;
      });
      if (score > 0) hits.push({ score, type: 'news', item: n });
    });

    road.forEach(r => {
      let score = 0;
      tokens.forEach(t => {
        if (matchWord(t, r.title + ' ' + r.phase)) score += 4;
        else if (matchWord(t, r.description)) score += 2;
      });
      if (score > 0) hits.push({ score, type: 'roadmap', item: r });
    });

    hits.sort((a, b) => b.score - a.score);

    if (hits.length > 0) {
      const best = hits[0];
      context = best;
      const more = hits.length > 1 ? `\n(Есть ещё совпадений: ${hits.length - 1})` : '';

      if (best.type === 'game') {
        const g = best.item;
        const btns = g.url ? [{ label: '[ЗАПУСТИТЬ ИГРУ]', onClick: () => env.openGame(g.url) }] : [];
        return {
          text: `[ПРОЕКТ: ${g.title.toUpperCase()}]\nСтатус: ${g.status}\n${g.description}${more}`,
          buttons: btns
        };
      }
      if (best.type === 'news') {
        const n = best.item;
        return {
          text: `[НОВОСТЬ // ${n.tag}]\n${n.title}\n${n.summary}${more}`,
          buttons: [{ label: '[ЧИТАТЬ СТАТЬЮ]', onClick: () => env.openNews(n.id) }]
        };
      }
      if (best.type === 'roadmap') {
        const r = best.item;
        return {
          text: `[ДОРОГА // ${r.phase}]\n${r.title} (${r.is_released ? 'Вышел' : 'В планах'})\n${r.description}${more}`
        };
      }
    }

    // 9. Общие вопросы по категориям
    if (/(игр|проект|поиграт|каталог)/i.test(q)) {
      if (!games.length) return { text: 'В каталоге пока нет опубликованных игр.' };
      context = { type: 'game', item: games[0] };
      const list = games.map((g, i) => `${i + 1}. ${g.title} — [${g.status}]`).join('\n');
      const btns = games.slice(0, 2).filter(g => g.url).map(g => ({ label: `[${g.title}]`, onClick: () => env.openGame(g.url) }));
      return { text: `ПРОЕКТЫ СТУДИИ (${games.length}):\n${list}\n\nНапиши название игры, чтобы узнать детали.`, buttons: btns };
    }

    if (/(новост|навост|нового|событ|патч|обнов)/i.test(q)) {
      if (!news.length) return { text: 'Свежих новостей пока нет.' };
      context = { type: 'news', item: news[0] };
      const list = news.slice(0, 3).map((n, i) => `${i + 1}. [${n.tag}] ${n.title}`).join('\n');
      return {
        text: `ПОСЛЕДНИЕ НОВОСТИ:\n${list}`,
        buttons: [{ label: '[ОТКРЫТЬ СВЕЖУЮ]', onClick: () => env.openNews(news[0].id) }]
      };
    }

    if (/(план|дорог|релиз|будущ|когда|разработ)/i.test(q)) {
      if (!road.length) return { text: 'Дорожная карта пока пуста.' };
      const list = road.map(r => `• ${r.phase}: ${r.title} ${r.is_released ? '✓' : '…'}`).join('\n');
      return { text: `ВЕКТОР РАЗВИТИЯ:\n${list}` };
    }

    return {
      text: `Не нашёл точного совпадения по запросу «${raw}».\nПопробуй спросить про игры, новости, планы или нажми [ПОМОЩЬ].`
    };
  }

  return { process };
})();