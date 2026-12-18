/* Tuteur IA : exercices adaptés et chat. Tous les appels à Claude passent par la
   fonction Supabase `korean-tutor` ; aucune clé API n'est présente dans le navigateur. */
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, text, className) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (className) e.className = className; return e; };
  const db = () => (typeof client !== 'undefined' ? client : null);

  async function callTutor(body) {
    const c = db();
    if (!c) throw new Error('Connexion indisponible. Recharge la page.');
    const { data, error } = await c.functions.invoke('korean-tutor', { body });
    if (error) {
      let message = error.message || 'Erreur du tuteur.';
      try { const payload = await error.context?.json?.(); if (payload?.error) message = payload.error; } catch {}
      throw new Error(message);
    }
    if (data?.error) throw new Error(data.error);
    return data;
  }

  // Lecture audio des passages coréens (MP3 si disponible, sinon voix de l'appareil).
  function speakButton(text, status) {
    const b = el('button', '🔊 Écouter');
    b.type = 'button';
    b.onclick = () => window.KoreanAudio?.play(text, status);
    return b;
  }
  const hangulOnly = text => (text.match(/[\uAC00-\uD7A3][\uAC00-\uD7A3\s.,?!~…'"0-9]*/g) || []).map(s => s.trim()).filter(s => s.length > 1).join(' ');

  // ---------- Onglets ----------
  const tabs = [[$('tab-ex'), $('panel-ex')], [$('tab-chat'), $('panel-chat')]];
  function selectTab(index) {
    tabs.forEach(([tab, panel], i) => { tab.setAttribute('aria-selected', String(i === index)); panel.hidden = i !== index; });
    if (index === 1) { loadChat(); $('chat-input').focus(); }
  }
  tabs.forEach(([tab], i) => tab.addEventListener('click', () => selectTab(i)));

  // ---------- Exercices ----------
  const focusSelect = $('gen-focus'), themeInput = $('gen-theme');
  focusSelect.addEventListener('change', () => { themeInput.hidden = focusSelect.value !== 'libre'; if (!themeInput.hidden) themeInput.focus(); });
  const list = $('exercise-list');
  let current = null;

  $('gen-form').addEventListener('submit', async event => {
    event.preventDefault();
    const button = $('gen-button'), status = $('gen-status');
    const focus = focusSelect.value === 'libre' ? themeInput.value.trim() : focusSelect.value;
    if (!focus) { status.textContent = 'Indique un thème.'; return; }
    button.disabled = true;
    status.textContent = 'Claude prépare ta série d’après ta progression… (environ 20 à 40 secondes)';
    try {
      current = await callTutor({ mode: 'exercises', focus, count: Number($('gen-count').value) });
      current.results = [];
      renderSeries();
      status.textContent = '';
    } catch (error) {
      status.textContent = error.message;
    } finally { button.disabled = false; }
  });

  function renderSeries() {
    list.replaceChildren();
    const head = el('div', null, 'tutor-card');
    head.append(el('h2', current.titre || 'Ta série'), el('p', '', 'series-summary'));
    list.append(head);
    current.exercices.forEach((ex, index) => list.append(renderExercise(ex, index)));
    updateSummary();
  }
  function updateSummary() {
    const done = current.results.filter(Boolean);
    const ok = done.filter(r => r === 'correct').length;
    list.querySelector('.series-summary').textContent = `${done.length} / ${current.exercices.length} corrigés · ${ok} juste${ok > 1 ? 's' : ''}`;
  }

  function renderExercise(ex, index) {
    const card = el('article', null, 'exercise');
    const labels = { choix: 'Choix multiple', ecrit: 'Écriture', ecoute: 'Écoute' };
    card.append(el('p', `${index + 1}. ${labels[ex.type] || 'Exercice'} · ${ex.notion}`, 'ex-meta'));
    card.append(el('p', ex.consigne, 'ex-consigne'));
    if (ex.texte) card.append(el('p', ex.texte, 'ex-texte'));
    const audioStatus = el('p', '', 'notice');
    if (ex.audio) card.append(speakButton(ex.audio, audioStatus), audioStatus);
    else if (/[\uAC00-\uD7A3]/.test(ex.texte)) card.append(speakButton(hangulOnly(ex.texte), audioStatus), audioStatus);

    let getAnswer;
    if (ex.choix?.length) {
      const box = el('div', null, 'ex-choices');
      let picked = null;
      for (const choice of ex.choix) {
        const b = el('button', choice); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        b.onclick = () => { picked = choice; box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); };
        box.append(b);
      }
      card.append(box);
      getAnswer = () => picked;
    } else {
      const area = el('textarea'); area.setAttribute('aria-label', 'Ta réponse'); area.lang = 'ko';
      area.placeholder = 'Écris ta réponse en hangeul…';
      card.append(area);
      getAnswer = () => area.value.trim();
    }
    const actions = el('div', null, 'ex-actions');
    const check = el('button', 'Vérifier'); check.type = 'button'; check.className = 'primary';
    const ask = el('button', 'Demander à Claude'); ask.type = 'button';
    const feedback = el('div'); feedback.hidden = true;
    actions.append(check, ask);
    card.append(actions, feedback);

    let lastAnswer = '', lastResult = null;
    check.onclick = async () => {
      const answer = getAnswer();
      if (!answer) { feedback.hidden = false; feedback.className = 'ex-feedback'; feedback.textContent = 'Choisis ou écris une réponse.'; return; }
      check.disabled = true; feedback.hidden = false; feedback.className = 'ex-feedback'; feedback.textContent = 'Correction en cours…';
      try {
        const r = await callTutor({ mode: 'correct', set_id: current.set_id, index, answer });
        lastAnswer = answer; lastResult = r;
        const title = { correct: '✅ Juste !', presque: '🟡 Presque.', incorrect: '❌ Pas tout à fait.' }[r.verdict] || r.verdict;
        feedback.className = 'ex-feedback ' + r.verdict;
        feedback.replaceChildren(el('strong', title));
        if (r.verdict !== 'correct') feedback.append(el('div', 'Réponse attendue : ' + r.reponse));
        if (r.feedback) feedback.append(el('div', r.feedback));
        if (r.audio) feedback.append(el('div', 'Transcription : ' + r.audio));
        current.results[index] = r.verdict;
        updateSummary();
      } catch (error) {
        feedback.textContent = error.message;
      } finally { check.disabled = false; }
    };
    ask.onclick = () => {
      const parts = [`J'ai une question sur cet exercice : « ${ex.consigne} »`];
      if (ex.texte) parts.push(`Support : ${ex.texte}`);
      if (lastAnswer) parts.push(`J'ai répondu : « ${lastAnswer} »` + (lastResult ? ` (corrigé : ${lastResult.verdict}, attendu « ${lastResult.reponse} »)` : ''));
      parts.push('Peux-tu m’expliquer ?');
      selectTab(1);
      $('chat-input').value = parts.join('\n');
      $('chat-input').focus();
    };
    return card;
  }

  // ---------- Chat ----------
  const CONV_KEY = 'coreen-tuteur-conversation';
  const log = $('chat-log');
  let loadedFor = null;
  const conversationId = () => {
    let id = localStorage.getItem(CONV_KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(CONV_KEY, id); }
    return id;
  };

  function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  // Rendu Markdown minimal et sûr (le texte est échappé avant mise en forme).
  function renderMarkdown(text) {
    const lines = escapeHtml(text).split('\n');
    let html = '', inList = false;
    for (const line of lines) {
      const item = line.match(/^\s*[-*•]\s+(.*)$/) || line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (item) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${item[1]}</li>`; continue; }
      if (inList) { html += '</ul>'; inList = false; }
      const heading = line.match(/^#{1,4}\s+(.*)$/);
      html += heading ? `<strong>${heading[1]}</strong><br>` : (line.trim() ? line + '<br>' : '<br>');
    }
    if (inList) html += '</ul>';
    return html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/(<br>){3,}/g, '<br><br>');
  }
  function addMessage(role, content, pending) {
    const box = el('div', null, `msg ${role}${pending ? ' pending' : ''}`);
    if (role === 'assistant' && !pending) {
      box.innerHTML = renderMarkdown(content);
      const korean = hangulOnly(content);
      if (korean) { const st = el('span', '', 'notice'); box.append(el('br'), speakButton(korean, st), st); box.querySelector('button').className = 'speak'; }
    } else box.textContent = content;
    log.append(box);
    log.scrollTop = log.scrollHeight;
    return box;
  }

  async function loadChat(force) {
    const c = db(); if (!c) return;
    const id = conversationId();
    if (!force && loadedFor === id) return;
    loadedFor = id;
    log.replaceChildren();
    const { data, error } = await c.from('korean_tutor_messages').select('role,content').eq('conversation_id', id).order('created_at').limit(200);
    if (error) { $('chat-status').textContent = 'Historique indisponible : ' + error.message; return; }
    if (!data?.length) addMessage('assistant', '안녕하세요, Thomas ! Je suis ton tuteur. Pose-moi une question sur une leçon, demande-moi d’expliquer une erreur, ou dis « on pratique » pour t’entraîner à converser.');
    for (const m of data || []) addMessage(m.role, m.content);
  }

  $('chat-reset').addEventListener('click', () => { localStorage.setItem(CONV_KEY, crypto.randomUUID()); loadChat(true); });

  $('chat-form').addEventListener('submit', async event => {
    event.preventDefault();
    const input = $('chat-input'), send = $('chat-send'), status = $('chat-status');
    const message = input.value.trim();
    if (!message) return;
    send.disabled = true; status.textContent = '';
    addMessage('user', message);
    input.value = '';
    const pending = addMessage('assistant', 'Claude réfléchit…', true);
    try {
      const { reply } = await callTutor({ mode: 'chat', conversation_id: conversationId(), message });
      pending.remove();
      addMessage('assistant', reply);
    } catch (error) {
      pending.remove();
      status.textContent = error.message;
      input.value = message;
    } finally { send.disabled = false; input.focus(); }
  });
  $('chat-input').addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) $('chat-form').requestSubmit();
  });
})();
