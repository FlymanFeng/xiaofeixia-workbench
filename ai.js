(() => {
  'use strict';
  const content = window.AI_CONTENT;
  const competitions = window.AI_COMPETITIONS;
  const docs = new Map((window.WORKBENCH_DATA?.documents || []).map(doc => [doc.path, doc]));
  if (!content || !competitions) {
    document.body.innerHTML = '<main style="padding:40px;font-family:-apple-system"><h1>AI+ 数据尚未生成</h1><p>请运行分析中枢/工作台/build.py 后刷新页面。</p></main>';
    return;
  }
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHTML = (value = '') => String(value).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  let activeGroup = 'all';
  let activeTier = 'all';
  let toastTimer;

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function openGuide() {
    const doc = docs.get(content.intro.guideDocPath);
    if (!doc) { showToast('调研建议文档尚未收录'); return; }
    $('#document-dialog-type').textContent = `${doc.kind} · ${doc.path}`;
    $('#document-dialog-title').textContent = doc.title;
    $('#document-body').innerHTML = doc.html;
    $('#document-body').scrollTop = 0;
    if (!$('#document-dialog').open) $('#document-dialog').showModal();
  }

  function renderIntro() {
    $('#ai-summary').textContent = content.intro.summary;
    $('#agent-summary').textContent = content.dataAgent.summary;
  }

  function renderWeekly() {
    $('#weekly-list').innerHTML = content.weekly.map((item, index) => `
      <article class="weekly-item">
        <span class="weekly-index">${String(index + 1).padStart(2, '0')}</span>
        <div>
          <h3>${escapeHTML(item.title)}</h3>
          <p>${escapeHTML(item.summary)}</p>
          <p class="weekly-why"><strong>与你相关：</strong>${escapeHTML(item.why)}</p>
        </div>
        <div class="weekly-meta">
          <span class="weekly-tag">${escapeHTML(item.tag)}</span>
          <a class="weekly-source" href="${escapeHTML(item.url)}" target="_blank" rel="noreferrer">${escapeHTML(item.source)} ↗</a>
        </div>
      </article>`).join('');
  }

  function renderAgent() {
    $('#agent-principles').innerHTML = content.dataAgent.principles.map(item => `
      <article class="agent-principle"><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.text)}</p></article>`).join('');
    $('#agent-capabilities').innerHTML = content.dataAgent.capabilities.map(item => `
      <div class="agent-capability"><span>${escapeHTML(item.label)}</span><strong>${escapeHTML(item.value)}</strong></div>`).join('');
    $('#evaluation-grid').innerHTML = content.dataAgent.evaluation.map(item => `
      <div class="evaluation-item"><strong>${escapeHTML(item.name)}</strong><span>${escapeHTML(item.check)}</span></div>`).join('');
    $('#agent-sources').innerHTML = '<span style="font-size:10px;opacity:.55;width:100%">官方阅读池</span>' + content.dataAgent.sources.map(source => `
      <a href="${escapeHTML(source.url)}" target="_blank" rel="noreferrer">${escapeHTML(source.title)} ↗</a>`).join('');
  }

  function renderCases() {
    $('#case-list').innerHTML = content.cases.map(item => `
      <a class="case-card" href="${escapeHTML(item.url)}" target="_blank" rel="noreferrer">
        <span class="case-source">${escapeHTML(item.source)}</span>
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.summary)}</p>
        <p class="case-lesson"><strong>可迁移的判断</strong>${escapeHTML(item.lesson)}</p>
        <span class="case-open">阅读官方案例 ↗</span>
      </a>`).join('');
  }

  function renderEvaluation() {
    $('#evaluation-formula').innerHTML = content.evaluation.formula.map(item => `<span>${escapeHTML(item)}</span>`).join('');
    $('#evaluation-notes').innerHTML = content.evaluation.notes.map((note, index) => `
      <div class="evaluation-note"><span>${String(index + 1).padStart(2, '0')}</span><div>${escapeHTML(note)}</div></div>`).join('');
  }

  function renderCompetitions() {
    const query = $('#competition-search').value.trim().toLowerCase();
    const filtered = competitions.filter(item => {
      if (activeGroup !== 'all' && item.group !== activeGroup) return false;
      if (activeTier !== 'all' && item.tier !== activeTier) return false;
      return !query || `${item.id} ${item.title} ${item.business} ${item.insight}`.toLowerCase().includes(query);
    });
    $('#competition-count').textContent = `${filtered.length} / ${competitions.length} 个课题`;
    $('#competition-empty').hidden = filtered.length > 0;
    const tierLabel = {first: '优先', second: '扩展', readonly: '只读'};
    $('#competition-list').innerHTML = filtered.map(item => `
      <article class="competition-row">
        <span class="competition-id">${escapeHTML(item.id)}</span>
        <div>
          <strong class="competition-name">${escapeHTML(item.title)}</strong>
          <a class="competition-source" href="${escapeHTML(item.url)}" target="_blank" rel="noreferrer">原始来源 ↗</a>
        </div>
        <div class="competition-insight"><strong>${escapeHTML(item.business)}</strong>${escapeHTML(item.insight)}</div>
        <div class="competition-meta"><span class="tier-${escapeHTML(item.tier)}">${tierLabel[item.tier]}</span><span>${escapeHTML(item.status)}</span></div>
      </article>`).join('');
  }

  function renderCognition() {
    $('#cognition-list').innerHTML = content.cognition.map(item => `
      <article class="cognition-item"><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.text)}</p></article>`).join('');
  }

  function initTheme() {
    const saved = localStorage.getItem('workbench-theme');
    const dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('#theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('workbench-theme', next);
    });
  }

  function bindEvents() {
    $('#open-ai-guide').addEventListener('click', openGuide);
    $('#open-source-guide').addEventListener('click', openGuide);
    $('[data-close-document]').addEventListener('click', () => $('#document-dialog').close());
    $('#document-dialog').addEventListener('click', event => {
      if (event.target === $('#document-dialog')) {
        const rect = $('#document-dialog').getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) $('#document-dialog').close();
      }
    });
    $$('.competition-toolbar [data-group]').forEach(button => button.addEventListener('click', () => {
      activeGroup = button.dataset.group;
      $$('.competition-toolbar [data-group]').forEach(item => item.classList.toggle('active', item === button));
      renderCompetitions();
    }));
    $('#tier-filter').addEventListener('change', event => {
      activeTier = event.target.value;
      renderCompetitions();
    });
    $('#competition-search').addEventListener('input', renderCompetitions);
  }

  initTheme();
  renderIntro();
  renderWeekly();
  renderAgent();
  renderCases();
  renderEvaluation();
  renderCompetitions();
  renderCognition();
  bindEvents();
})();
