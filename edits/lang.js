// The page in other languages. It follows the phone: the first of its languages that is here, or English. ?lang=es (ja, de, fr, pt, en) picks one by hand.
// The button at the top right goes to English and back. Phones set to English never see it.
// The page and its scripts stay written in English; whatever text appears is swapped here before it is painted, so nothing else has to know about it.
// Place names are the games' own (Bulbapedia and PokeAPI, 12-19); Spanish ones are those of Spain, which the games used everywhere.
(() => {
  const L = ['es', 'ja', 'de', 'fr', 'pt'], W = {
    'Make content people remember.': ['Crea contenido inolvidable.', '記憶に残る\u200b動画を作ろう。', 'Content, der im Kopf bleibt.', 'Crée du contenu qui marque.', 'Crie conteúdo inesquecível.'],
    'Your all-in-one tool for bringing ideas to life.': ['Tu herramienta todo en uno para dar vida a tus ideas.', 'アイデアをかたちにする、オールインワンツール。', 'Dein All-in-one-Tool, das Ideen zum Leben erweckt.', 'Ton outil tout-en-un pour donner vie à tes idées.', 'Sua ferramenta tudo em um para dar vida às ideias.'],
    'Get early access': ['Acceso anticipado', '先行登録する', 'Früher Zugang', 'Accès anticipé', 'Acesso antecipado'],
    'Your email': ['Tu correo', 'メールアドレス', 'E-Mail', 'E-mail', 'Seu e-mail'],
    'Story edits': ['Edits de historia', 'ストーリー編集', 'Story-Edits', 'Edits histoire', 'Edits de história'],
    'Game edits': ['Edits de juegos', 'ゲーム編集', 'Game-Edits', 'Edits de jeux', 'Edits de jogos'],
    'Which kind of edit': ['Qué tipo de edit', '編集の種類', 'Welche Art von Edit', "Quel type d'edit", 'Que tipo de edit'],
    'Tap for sound': ['Toca para oírlo', 'タップで音を出す', 'Tippen für Ton', 'Appuie pour le son', 'Toque para ouvir'],
    'Sound': ['Sonido', '音', 'Ton', 'Son', 'Som'],
    'Play': ['Reproducir', '再生', 'Abspielen', 'Lire', 'Reproduzir'], 'Pause': ['Pausar', '一時停止', 'Pausieren', 'Mettre en pause', 'Pausar'],
    'The edit': ['El edit', '編集動画', 'Das Edit', "L'edit", 'O edit'], 'Where the edit is': ['Momento del edit', '再生位置', 'Stelle im Edit', "Position dans l'edit", 'Momento do edit'],
    'Earlier edits': ['Edits anteriores', '前の動画', 'Vorherige Edits', 'Edits précédents', 'Edits anteriores'], 'More edits': ['Más edits', '次の動画', 'Weitere Edits', "Plus d'edits", 'Mais edits'],
    'Tracka Edit helps you': ['Tracka Edit te ayuda a', 'Tracka Editでできること', 'Tracka Edit hilft dir', "Tracka Edit t'aide à", 'O Tracka Edit te ajuda a'],
    'Plan the story': ['Planear la historia', 'ストーリーを練る', 'Story planen', "Préparer l'histoire", 'Planejar a história'],
    'Dream every shot': ['Soñar cada toma', 'カットを思い描く', 'Szenen erträumen', 'Rêver chaque plan', 'Sonhar cada cena'],
    'Animate': ['Animar', '絵を動かす', 'Animieren', 'Animer', 'Animar'],
    'Sync the music': ['Sincronizar la música', '音楽に合わせる', 'Musik abstimmen', 'Caler la musique', 'Sincronizar a música'],
    'Pick the moments': ['Elegir los momentos', '名場面を選ぶ', 'Momente auswählen', 'Choisir les moments', 'Escolher os momentos'],
    'Find every note': ['Encontrar cada nota', '音をすべて拾う', 'Jede Note finden', 'Trouver chaque note', 'Encontrar cada nota'],
    'Cut on the beat': ['Cortar al ritmo', 'ビートで切り替える', 'Im Takt schneiden', 'Couper en rythme', 'Cortar no ritmo'],
    'Post it': ['Publicarlo', '投稿する', 'Posten', 'Publier', 'Postar'],
    'More of mine': ['Más de mis edits', 'ほかの作品', 'Mehr von mir', 'Mes autres edits', 'Mais edits meus'],
    'Join the first 1,000': ['Únete a los primeros 1000', '最初の1,000人に加わろう', 'Sei unter den ersten 1.000', 'Rejoins les 1 000 premiers', 'Entre para os primeiros 1.000'],
    'Privacy': ['Privacidad', 'プライバシー', 'Datenschutz', 'Confidentialité', 'Privacidade'], 'Tracka, the app': ['Tracka, la app', 'Trackaアプリ', 'Tracka, die App', "Tracka, l'appli", 'Tracka, o app'],
    "You're on the list.": ['Ya estás en la lista.', '登録できました。', 'Du bist auf der Liste.', 'Tu es sur la liste.', 'Você está na lista.'],
    'This is a preview. Nothing was saved.': ['Es una vista previa. No se guardó nada.', 'プレビューです。何も保存されていません。', 'Das ist eine Vorschau. Nichts wurde gespeichert.', "C'est un aperçu. Rien n'a été enregistré.", 'Isto é uma prévia. Nada foi salvo.'],
    'Enter your email.': ['Escribe tu correo.', 'メールアドレスを入力してください。', 'Gib deine E-Mail ein.', 'Entre ton e-mail.', 'Digite seu e-mail.'],
    "That email doesn't look right.": ['Ese correo no parece correcto.', 'メールアドレスを確認してください。', 'Diese E-Mail scheint nicht zu stimmen.', 'Cet e-mail ne semble pas correct.', 'Esse e-mail não parece certo.'],
    "That didn't go through. Try again.": ['No se pudo enviar. Inténtalo de nuevo.', '送信できませんでした。もう一度お試しください。', 'Das hat nicht geklappt. Versuch es noch mal.', "L'envoi n'a pas marché. Réessaie.", 'Não deu certo. Tente de novo.'],
    "That didn't save. Try again in a minute.": ['No se guardó. Inténtalo en un minuto.', '保存できませんでした。1分後にもう一度お試しください。', 'Das wurde nicht gespeichert. Versuch es in einer Minute noch mal.', "Ça n'a pas été enregistré. Réessaie dans une minute.", 'Não foi salvo. Tente de novo em um minuto.'],
    'Too many signups from here. Try again in an hour.': ['Demasiados registros desde aquí. Inténtalo en una hora.', '登録が多すぎます。1時間後にもう一度お試しください。', 'Zu viele Anmeldungen von hier. Versuch es in einer Stunde noch mal.', "Trop d'inscriptions d'ici. Réessaie dans une heure.", 'Muitos cadastros daqui. Tente de novo em uma hora.'],
    'Something broke on our side. Try again later.': ['Algo falló de nuestro lado. Inténtalo más tarde.', 'こちら側で問題が発生しました。あとでもう一度お試しください。', 'Bei uns ist etwas schiefgelaufen. Versuch es später noch mal.', 'Un problème est survenu de notre côté. Réessaie plus tard.', 'Algo deu errado do nosso lado. Tente mais tarde.'],
    'Lake Verity': ['Lago Veraz', 'シンジ湖', 'See der Wahrheit', 'Lac Vérité', 0], 'Eterna Forest': ['Bosque Vetusto', 'ハクタイの森', 'Ewigwald', 'Forêt Vestigion', 0], 'Canalave City': ['Ciudad Canal', 'ミオシティ', 'Fleetburg', 'Joliberges', 0],
    'Aspertia City': ['Ciudad Engobe', 'ヒオウギシティ', 'Eventura City', 'Pavonnay', 0], 'Undella Town': ['Pueblo Arenisca', 'サザナミタウン', 'Ondula', 'Vaguelone', 0], 'Littleroot': ['Villa Raíz', 'ミシロタウン', 'Wurzelheim', 'Bourg-en-Vol', 0],
    'Cianwood City': ['Ciudad Orquídea', 'タンバシティ', 'Anemonia City', 'Irisia', 0], 'Kalos': [0, 'カロス地方', 0, 0, 0], 'Omega Ruby Alpha Sapphire': ['Rubí Omega Zafiro Alfa', 'オメガルビー アルファサファイア', 'Omega Rubin Alpha Saphir', 'Rubis Oméga Saphir Alpha', 0], 'Alola': [0, 'アローラ地方', 0, 0, 0],
    'A story edit of Twinleaf Town': ['Un edit de historia de Pueblo Hojaverde', 'フタバタウンのストーリー編集', 'Ein Story-Edit von Zweiblattdorf', 'Un edit histoire de Bonaugure', 'Um edit de história de Twinleaf Town'],
    'A game edit of HeartGold and SoulSilver': ['Un edit de HeartGold y SoulSilver', 'ハートゴールド・ソウルシルバーのゲーム編集', 'Ein Game-Edit von HeartGold und SoulSilver', 'Un edit de HeartGold et SoulSilver', 'Um edit de HeartGold e SoulSilver'],
    // what is on screen, read out by screen readers
    'The TV clicks off': ['Se apaga la tele', 'テレビが消える', 'Der Fernseher geht aus', "La télé s'éteint", 'A TV desliga'], 'Bored on the rug': ['Aburrida en la alfombra', 'ラグの上で退屈', 'Gelangweilt auf dem Teppich', "L'ennui sur le tapis", 'Entediada no tapete'],
    "Mom's warning": ['El aviso de mamá', 'ママの注意', 'Mamas Warnung', "L'avertissement de maman", 'O aviso da mãe'], 'Out the front door': ['Sale de casa', '玄関を出る', 'Aus der Haustür', "Par la porte d'entrée", 'Saindo de casa'],
    'The town opens up': ['Aparece el pueblo', '町が広がる', 'Das Dorf öffnet sich', 'Le village se dévoile', 'A cidade aparece'], 'Eyes on the tall grass': ['La mirada en la hierba alta', '草むらを見つめる', 'Blick aufs hohe Gras', 'Les yeux sur les hautes herbes', 'De olho na grama alta'],
    'Her best friend crashes in': ['Su mejor amigo choca con ella', '親友がぶつかってくる', 'Ihr bester Freund rennt sie um', 'Son meilleur ami lui fonce dedans', 'O melhor amigo esbarra nela'], 'He runs for the lake': ['Él corre hacia el lago', '湖へ走っていく', 'Er rennt zum See', 'Il court vers le lac', 'Ele corre para o lago'],
    'The lake': ['El lago', '湖', 'Der See', 'Le lac', 'O lago'], 'Picking a partner': ['Elige compañero', 'パートナーを選ぶ', 'Die Partnerwahl', 'Le choix du partenaire', 'Escolhendo um parceiro'], 'The first battle': ['El primer combate', '初めてのバトル', 'Der erste Kampf', 'Le premier combat', 'A primeira batalha'],
    'Home by sunset': ['En casa al atardecer', '夕暮れに帰宅', 'Bei Sonnenuntergang zu Hause', 'De retour au coucher du soleil', 'Em casa ao pôr do sol'], 'New running shoes': ['Deportivas nuevas', '新しいランニングシューズ', 'Neue Turbotreter', 'De nouvelles chaussures de sport', 'Tênis de corrida novos'],
    'Running out again': ['Sale corriendo otra vez', 'また駆け出す', 'Wieder hinaus', 'Elle repart en courant', 'Saindo correndo de novo'], 'Save the game': ['Guarda la partida', 'レポートを書く', 'Das Spiel speichern', 'Sauvegarder la partie', 'Salvando o jogo'], 'It was a game all along': ['Todo era un juego', 'ずっとゲームだった', 'Es war alles ein Spiel', "Ce n'était qu'un jeu", 'Era um jogo o tempo todo'],
    'The hook': ['El gancho', 'つかみ', 'Der Einstieg', "L'accroche", 'O gancho'], 'The fast run': ['La parte rápida', '速いパート', 'Der schnelle Lauf', 'Le passage rapide', 'A parte rápida'], 'The harp': ['El arpa', 'ハープ', 'Die Harfe', 'La harpe', 'A harpa'],
    'The quiet bit': ['La parte tranquila', '静かなパート', 'Die ruhige Stelle', 'Le passage calme', 'A parte calma'], 'The melody': ['La melodía', 'メロディー', 'Die Melodie', 'La mélodie', 'A melodia'], 'The ending': ['El final', 'エンディング', 'Das Ende', 'La fin', 'O final'],
  };
  const pick = own => own.map(l => String(l).toLowerCase().split('-')[0]).find(l => l === 'en' || L.includes(l)) || 'en', asked = new URLSearchParams(location.search).get('lang');
  const home = pick(navigator.languages?.length ? navigator.languages : [navigator.language || 'en']), lang = asked ? pick([asked]) : home, k = L.indexOf(lang), to = lang === 'en' ? home : 'en'; window.LANG = lang;
  if (to !== lang) { const put = () => { const h = document.querySelector('header'); if (!h || !document.querySelector('main')) return; see.disconnect(); const a = document.createElement('a'), u = new URL(location.href); u.hash = ''; to === home ? u.searchParams.delete('lang') : u.searchParams.set('lang', to);
    a.className = 'tongue'; a.href = u.pathname + u.search; a.lang = a.hreflang = to; a.textContent = { en: 'English', es: 'Español', ja: '日本語', de: 'Deutsch', fr: 'Français', pt: 'Português' }[to]; h.append(a); }, see = new MutationObserver(put); see.observe(document.documentElement, { childList: true, subtree: true }); }
  if (k < 0) return; document.documentElement.lang = lang;

  const word = s => W[s]?.[k] || s, big = (n, u) => { const v = parseFloat(n) * (u === 'M' ? 1e6 : 1e3); try { return new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(v); } catch { return n + u; } };
  const views = (n, on) => [`${n} vistas${on ? ' en ' + on : ''}`, `${on ? on + 'で' : ''}${n}回再生`, `${n} Aufrufe${on ? ' auf ' + on : ''}`, `${n} vues${on ? ' sur ' + on : ''}`, `${n} visualizações${on ? ' no ' + on : ''}`][k];
  const tile = (play, p) => (play ? [`Reproducir con sonido: ${p}`, `${p}を音ありで再生`, `${p} mit Ton abspielen`, `Lire avec le son : ${p}`, `Reproduzir com som: ${p}`] : [`Pausar: ${p}`, `${p}を一時停止`, `${p} pausieren`, `Mettre en pause : ${p}`, `Pausar: ${p}`])[k];
  function say(s) {
    if (W[s]) return word(s); let m;
    if (m = /^([\d.]+)([KM]) views(?: on (\w+))?$/.exec(s)) return views(big(m[1], m[2]), m[3]);
    if (m = /^(Play|Pause) the (.+) edit( with sound)?$/.exec(s)) return tile(m[1] === 'Play', word(m[2]));
    if (m = /^(\d+:\d\d) of (\d+:\d\d), (.+)$/.exec(s)) return `${m[1]} / ${m[2]}, ${word(m[3])}`;
    return s;
  }
  const ATTR = ['aria-label', 'placeholder', 'aria-valuetext'];
  const text = n => { if (/^(SCRIPT|STYLE)$/.test(n.parentNode?.nodeName)) return; const t = n.data.trim(); if (!t) return; const x = say(t); if (x !== t) n.data = n.data.replace(t, () => x); };
  const marks = e => ATTR.forEach(a => { const t = e.getAttribute(a); if (t) { const x = say(t); if (x !== t) e.setAttribute(a, x); } });
  const all = n => { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return; marks(n); const w = document.createTreeWalker(n, 5); while (w.nextNode()) w.currentNode.nodeType === 3 ? text(w.currentNode) : marks(w.currentNode); };
  new MutationObserver(list => list.forEach(m => m.type === 'childList' ? m.addedNodes.forEach(all) : m.type === 'attributes' ? marks(m.target) : text(m.target))).observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTR });
  addEventListener('DOMContentLoaded', () => all(document.body));
})();
