(() => {
  const locales = window.solucciLocales;
  if (!locales) return;
  const sceneBase = new URL('../assets/idiomas/', document.currentScript.src);
  const countryEndpoint = new URL('../idioma/pais.php', document.currentScript.src);
  const siteBase = new URL('../', document.currentScript.src);
  const languages = {pt: ['pt-BR', 'Português', 'br'], en: ['en', 'English', 'us'], es: ['es', 'Español', 'es'], fr: ['fr', 'Français', 'fr']};
  const storageKey = 'solucci-language';
  function languageCode(value) {
    const code = String(value || '').toLowerCase().trim().split(/[-_]/)[0];
    if (code === 'br') return 'pt';
    if (code === 'us') return 'en';
    return Object.keys(languages).includes(code) ? code : null;
  }
  function manualPreference() {
    try {
      const saved = localStorage.getItem(storageKey);
      // A versão anterior gravava br inclusive quando ninguém usava o seletor.
      return saved === 'br' ? null : languageCode(saved);
    } catch { return null; }
  }
  const urlLanguage = languageCode(new URL(location.href).searchParams.get('lang'));
  const browserLanguages = [...(navigator.languages || []), navigator.language].map(languageCode).filter(Boolean);
  const browserLanguage = browserLanguages[0] || 'en';
  let preferred = urlLanguage || manualPreference();
  let current = preferred || 'pt';
  // Idiomas atendidos que têm uso nacional no território. Nos grupos mistos, a primeira sigla é o padrão local.
  const countryGroups = {
    pt: 'AO BR CV GW MO MZ PT ST TL',
    en: 'AG AI AS AU BB BM BS BW BZ CC CK CX DM ER FJ FK FM GB GD GG GH GI GM GS GU GY HK IE IM IN IO JE JM KE KI KN KY LC LR LS MH MP MS MT MW NA NF NG NR NU NZ PG PH PK PN PW SB SD SG SH SL SS SX SZ TC TK TO TT TV TZ UG UM US VC VG VI WS ZA ZM ZW',
    es: 'AR BO CL CO CR CU DO EA EC ES GT HN IC MX NI PA PE PY SV UY VE',
    fr: 'BE BF BJ BL CD CF CG CH CI DJ FR GA GF GN GP HT KM LU MC MF ML MQ NC NE PF PM RE SN TD TG WF YT',
    'en fr': 'CA VU', 'fr en': 'BI CM MG MU RW SC', 'es en': 'PR', 'es fr pt': 'GQ'
  };
  function setDetected(code) {
    if (!preferred && current !== code) {
      current = code;
      applyLanguage();
    }
  }
  async function detectCountry() {
    if (!window.fetch || !window.AbortController) {
      setDetected(browserLanguage);
      return;
    }
    const controller = new AbortController();
    let detected = browserLanguage;
    // Um retorno rápido da hospedagem evita alternar o conteúdo duas vezes durante a primeira pintura.
    const fallback = setTimeout(() => setDetected(browserLanguage), 100);
    const timeout = setTimeout(() => controller.abort(), 1500);
    try {
      const response = await fetch(countryEndpoint, {cache: 'no-store', credentials: 'omit', signal: controller.signal});
      if (!response.ok) return;
      const {country} = await response.json();
      const group = Object.keys(countryGroups).find(key => countryGroups[key].split(' ').includes(country));
      if (group) {
        const available = group.split(' ');
        detected = browserLanguages.find(code => available.includes(code)) || available[0];
      }
    } catch {
      // Sem resposta da hospedagem, segue a preferência do navegador.
    } finally {
      clearTimeout(fallback);
      clearTimeout(timeout);
      setDetected(detected);
    }
  }
  function updateAddress(code) {
    const url = new URL(location.href);
    if (code && url.searchParams.get('lang') !== code) url.searchParams.set('lang', code);
    else if (!code) url.searchParams.delete('lang');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }
  const textState = new WeakMap();
  const attributeState = new WeakMap();
  const header = document.querySelector('.header');
  const trigger = document.createElement('button');
  trigger.className = 'language-trigger';
  trigger.type = 'button';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', 'language-panel');
  trigger.setAttribute('aria-label', 'Selecionar idioma');
  trigger.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6.5h14M5 17.5h14"/></svg><span data-language-code></span>';
  header.append(trigger);
  const panel = document.createElement('dialog');
  panel.id = 'language-panel';
  panel.className = 'language-panel';
  panel.setAttribute('aria-labelledby', 'language-title');
  panel.innerHTML = '<div class="language-heading"><h2 id="language-title">Escolha seu idioma.</h2><button type="button" class="language-close" aria-label="Fechar seletor de idioma"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><div class="language-options" data-no-translate></div><p class="language-note">As telas dos projetos permanecem no idioma original.</p>';
  document.body.append(panel);
  const options = panel.querySelector('.language-options');
  Object.entries(languages).forEach(([code, [lang, name, asset]]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.locale = code;
    button.lang = lang;
    button.innerHTML = `<span class="language-scene" aria-hidden="true"><img src="${sceneBase}${asset}-cartoon-v3.webp" alt="" loading="lazy"></span><span class="language-code">${code.toUpperCase()}</span><span class="language-name">${name}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>`;
    button.addEventListener('click', () => {
      preferred = current = code;
      try { localStorage.setItem(storageKey, code); } catch { /* O idioma segue no link da página. */ }
      updateAddress(code);
      applyLanguage();
      panel.close();
    });
    options.append(button);
  });
  trigger.querySelector('[data-language-code]').setAttribute('data-no-translate', '');
  const normalize = text => text.trim().replace(/\s+/g, ' ');
  function translate(value) {
    const key = normalize(value);
    const dictionary = locales[languages[current][2]];
    let translated = dictionary?.[key];
    if (translated === undefined && /^(Conlife|Sorteio Fácil|Bestfisio|Brain Restart|Coonect): /.test(key)) {
      const separator = key.indexOf(': ') + 2;
      const suffix = dictionary?.[key.slice(separator)];
      if (suffix) translated = key.slice(0, separator) + suffix;
    }
    return translated === undefined ? value : value.replace(value.trim(), translated);
  }
  function translateTree() {
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement || node.parentElement.closest('script,style,[data-no-translate]') || !node.data.trim()) continue;
      let state = textState.get(node);
      if (!state || node.data !== state.last) state = {source: node.data, last: node.data};
      const value = current === 'pt' ? state.source : translate(state.source);
      if (node.data !== value) node.data = value;
      state.last = value;
      textState.set(node, state);
    }
    document.querySelectorAll('[aria-label],[alt],[title],meta[name="description"]').forEach(element => {
      if (element.closest('[data-no-translate]') || element.matches('meta:not([name="description"])')) return;
      let states = attributeState.get(element);
      if (!states) { states = {}; attributeState.set(element, states); }
      ['aria-label', 'alt', 'title', ...(element.tagName === 'META' ? ['content'] : [])].forEach(attribute => {
        if (!element.hasAttribute(attribute)) return;
        const raw = element.getAttribute(attribute);
        let state = states[attribute];
        if (!state || raw !== state.last) state = {source: raw, last: raw};
        const value = current === 'pt' ? state.source : translate(state.source);
        if (raw !== value) element.setAttribute(attribute, value);
        state.last = value;
        states[attribute] = state;
      });
    });
  }
  function applyLanguage() {
    document.documentElement.lang = languages[current][0];
    document.documentElement.dataset.language = languages[current][2];
    trigger.querySelector('[data-language-code]').textContent = current.toUpperCase();
    trigger.setAttribute('aria-description', languages[current][1]);
    const greetings = {pt: 'Oi, Solucci. Quero conversar sobre um projeto.', en: 'Hi, Solucci. I would like to discuss a project.', es: 'Hola, Solucci. Quiero hablar sobre un proyecto.', fr: 'Bonjour Solucci. Je souhaite discuter d’un projet.'};
    document.querySelectorAll('a[href^="https://wa.me/5512981569832"]').forEach(link => {
      const contact = new URL(link.href);
      const project = link.dataset.contactCase;
      const caseGreetings = {
        pt: `Oi, Solucci. Vi o case ${project} e quero conversar sobre meu projeto.`,
        en: `Hi, Solucci. I saw the ${project} case study and would like to discuss my project.`,
        es: `Hola, Solucci. Vi el caso ${project} y quiero hablar sobre mi proyecto.`,
        fr: `Bonjour Solucci. J’ai vu le projet ${project} et souhaite parler de mon projet.`
      };
      contact.searchParams.set('text', project ? caseGreetings[current] : greetings[current]);
      link.href = contact.href;
    });
    options.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.locale === current)));
    if (preferred) {
      document.querySelectorAll('a[href]').forEach(link => {
        if (link.getAttribute('href').startsWith('#')) return;
        const url = new URL(link.href, location.href);
        if (url.origin !== siteBase.origin || !url.pathname.startsWith(siteBase.pathname)) return;
        const path = url.pathname.slice(siteBase.pathname.length);
        if (path !== '' && path !== 'index.html' && !/^cases\/[^/]+\.html$/.test(path)) return;
        url.searchParams.set('lang', current);
        link.href = url.href;
      });
    }
    translateTree();
  }
  trigger.addEventListener('click', () => {
    panel.showModal();
    options.querySelector(`[data-locale="${current}"]`).focus();
  });
  panel.querySelector('.language-close').addEventListener('click', () => panel.close());
  panel.addEventListener('click', event => {
    const bounds = panel.getBoundingClientRect();
    if (event.target === panel && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) panel.close();
  });
  panel.addEventListener('close', () => trigger.focus({preventScroll: true}));
  let scheduled = false;
  new MutationObserver(records => {
    if (records.every(record => (record.target.nodeType === Node.TEXT_NODE ? record.target.parentElement : record.target).closest('.scene-coordinate,[data-no-translate]'))) return;
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; translateTree(); });
  }).observe(document.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'alt', 'title']});
  if (new URL(location.href).searchParams.has('lang')) updateAddress(urlLanguage);
  applyLanguage();
  if (!preferred) detectCountry();
})();
