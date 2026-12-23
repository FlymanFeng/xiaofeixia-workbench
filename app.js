(() => {
  'use strict';
  const data = window.WORKBENCH_DATA;
  if (!data) {
    document.body.innerHTML = '<main style="padding:40px;font-family:-apple-system"><h1>工作台数据尚未生成</h1><p>请运行分析中枢/工作台/build.py 后刷新页面。</p></main>';
    return;
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHTML = (value = '') => String(value).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const docMap = new Map(data.documents.map(doc => [doc.id, doc]));
  let activeRhythm = 'weekly';
  let activeFilter = 'all';
  let toastTimer;

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function openDocument(id, headingIndex = null) {
    const doc = docMap.get(id);
    if (!doc) { showToast('这份文档尚未生成'); return; }
    $('#document-dialog-type').textContent = `${doc.kind} · ${doc.path}`;
    $('#document-dialog-title').textContent = doc.title;
    $('#document-body').innerHTML = doc.html;
    $('#document-body').scrollTop = 0;
    const dialog = $('#document-dialog');
    if (!dialog.open) dialog.showModal();
    if (headingIndex !== null) {
      const headings = $$('#document-body h2').filter(heading => heading.textContent.includes('卡片'));
      const target = headings[headingIndex];
      if (target) {
        target.id = 'focused-insight-card';
        target.classList.add('focused-heading');
        requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
      }
    }
  }

  function renderFocus() {
    $('#generated-at').textContent = `更新于 ${data.generatedAt}`;
    $('#focus-title').textContent = data.weekly.title;
    $('#focus-summary').textContent = data.weekly.summary;
    $('#focus-actions').innerHTML = data.weekly.actions.map(item => `
      <div class="action-item">
        <span class="priority">${escapeHTML(item.priority)}</span>
        <p>${escapeHTML(item.text)}</p>
      </div>`).join('');
    $('#confirm-count').textContent = data.weekly.confirmations.length;
    $('#confirm-list').innerHTML = data.weekly.confirmations.map(item => `<li>${escapeHTML(item)}</li>`).join('');
    const weeklyId = data.rhythms.weekly.docId;
    $('#latest-weekly-link').addEventListener('click', event => {
      if (weeklyId) { event.preventDefault(); openDocument(weeklyId); }
    });
    $('#weekly-source').addEventListener('click', event => {
      event.preventDefault();
      if (weeklyId) openDocument(weeklyId); else showToast('本周审核尚未生成');
    });
  }

  function renderRhythm(key) {
    activeRhythm = key;
    const rhythm = data.rhythms[key];
    $$('.rhythm-tabs [role="tab"]').forEach(tab => {
      const selected = tab.dataset.rhythm === key;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    $('#rhythm-panel').setAttribute('aria-labelledby', `tab-${key}`);
    $('#rhythm-label').textContent = rhythm.label;
    $('#rhythm-doc-title').textContent = rhythm.title;
    $('#rhythm-doc-description').textContent = rhythm.description;
    const available = rhythm.docId && docMap.has(rhythm.docId);
    const title = key === 'weekly' ? '本周最重要的推进判断' : key === 'monthly' ? '月末，重新理解本月的新证据' : '季末，把多项工作放回同一张图';
    $('#rhythm-content').innerHTML = `
      <p class="preview-label">${key === 'weekly' ? '推进判断' : key === 'monthly' ? '认知增量' : '体系视角'}</p>
      <h3>${escapeHTML(title)}</h3>
      <p>${escapeHTML(rhythm.description)}</p>
      <ul class="preview-points">${rhythm.points.map(point => `<li>${escapeHTML(point)}</li>`).join('')}</ul>`;
    $('#open-rhythm-doc').textContent = available ? '阅读全文' : key === 'quarterly' ? '阅读形式样板' : '等待月末生成';
  }

  function renderProjects() {
    const projects = data.projects.filter(project => activeFilter === 'all' || project.category === activeFilter);
    $('#project-count').textContent = `${projects.length} 项活跃工作`;
    $('#project-list').innerHTML = projects.map(project => `
      <button class="project-row" type="button" data-project="${escapeHTML(project.name)}" aria-label="查看 ${escapeHTML(project.name)} 的项目台账">
        <span><span class="project-name">${escapeHTML(project.name)}</span><span class="project-domain">${escapeHTML(project.domain)}</span></span>
        <span class="project-summary">${escapeHTML(project.summary)}</span>
        <span class="project-status">${escapeHTML(project.status)}<br>${escapeHTML(project.updated)}</span>
        <span class="project-arrow" aria-hidden="true">›</span>
      </button>`).join('');
  }

  function renderInsights() {
    $('#insight-cards').innerHTML = data.insights.cards.length ? data.insights.cards.map(card => `
      <button class="insight-card" type="button" data-insight-card-doc="${escapeHTML(card.docId)}" data-heading-index="${card.headingIndex}" aria-label="阅读外部洞察：${escapeHTML(card.title)}">
        <span class="insight-project">${escapeHTML(card.project)}</span>
        <h3>${escapeHTML(card.title)}</h3>
        <p>${escapeHTML(card.practice)}</p>
        <span class="insight-read">阅读卡片与来源 <span aria-hidden="true">›</span></span>
      </button>`).join('') : '<p class="empty-state">尚无外部洞察卡片。新内容会随月度或季度复盘按需沉淀。</p>';
    const docs = [
      ...data.insights.externalDocs.map(doc => ({...doc, type: '外部证据', status: '已归档'})),
      ...data.insights.topicDocs.map(doc => ({...doc, type: '历史选题', status: doc.status})),
    ];
    $('#insight-documents').innerHTML = docs.map(doc => `
      <button class="insight-doc-row" type="button" data-insight-doc="${escapeHTML(doc.id)}">
        <span><strong>${escapeHTML(doc.title)}</strong><small>${escapeHTML(doc.type)} · ${escapeHTML(doc.date)}</small></span>
        <span class="status-pill ${doc.status.includes('停用') ? 'archived' : ''}">${escapeHTML(doc.status)}</span>
      </button>`).join('');
  }

  function renderRoutines() {
    $('#routine-list').innerHTML = data.routines.map(routine => `
      <article class="routine-item">
        <span class="routine-symbol">${escapeHTML(routine.symbol)}</span>
        <h3>${escapeHTML(routine.name)}</h3>
        <p>${escapeHTML(routine.output)}</p>
        <div class="routine-meta"><span>${escapeHTML(routine.schedule)}</span><span>下次：${escapeHTML(routine.next)}</span></div>
      </article>`).join('');
  }

  function renderLibrary() {
    $('#library-grid').innerHTML = data.library.map(doc => `
      <button class="library-item" type="button" data-doc-id="${escapeHTML(doc.id)}">
        <span class="doc-type">${escapeHTML(doc.kind)}</span>
        <h3>${escapeHTML(doc.title)}</h3>
        <p>${escapeHTML(doc.description)}</p>
        <span class="doc-date">${escapeHTML(doc.date)}</span>
      </button>`).join('');
  }

  function openSearch() {
    const dialog = $('#search-dialog');
    if (!dialog.open) dialog.showModal();
    $('#search-input').value = '';
    renderSearchResults('');
    requestAnimationFrame(() => $('#search-input').focus());
  }

  function renderSearchResults(query) {
    const q = query.trim().toLowerCase();
    const docs = q ? data.documents.filter(doc => `${doc.title} ${doc.kind} ${doc.path} ${doc.plain}`.toLowerCase().includes(q)).slice(0, 12) : data.library;
    $('#search-results').innerHTML = docs.length ? docs.map(doc => `
      <button class="search-result" type="button" data-search-doc="${escapeHTML(doc.id)}">
        <strong>${escapeHTML(doc.title)}</strong>
        <span>${escapeHTML(doc.kind)} · ${escapeHTML(doc.path)}</span>
        ${q ? `<p>${escapeHTML(doc.description || doc.plain.slice(0, 100))}</p>` : ''}
      </button>`).join('') : '<p class="search-placeholder">没有找到相关内容。可以换一个业务关键词。</p>';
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

  function initNavigation() {
    const links = $$('.topnav a');
    const sections = ['overview', 'rhythm', 'projects', 'insights', 'library'].map(id => document.getElementById(id));
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      links.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${visible.target.id}`));
    }, {rootMargin: '-20% 0px -55%', threshold: [0, .1, .5]});
    sections.forEach(section => observer.observe(section));
  }

  function bindEvents() {
    $$('.rhythm-tabs [role="tab"]').forEach((tab, index, tabs) => {
      tab.addEventListener('click', () => renderRhythm(tab.dataset.rhythm));
      tab.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        let next = index;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        tabs[next].focus(); renderRhythm(tabs[next].dataset.rhythm);
      });
    });
    $('#open-rhythm-doc').addEventListener('click', () => openDocument(data.rhythms[activeRhythm].docId));
    $$('.filter-chip').forEach(chip => chip.addEventListener('click', () => {
      activeFilter = chip.dataset.filter;
      $$('.filter-chip').forEach(item => item.classList.toggle('active', item === chip));
      renderProjects();
    }));
    $('#project-list').addEventListener('click', event => {
      if (event.target.closest('.project-row')) openDocument(data.library.find(doc => doc.path === '项目台账.md').id);
    });
    $('#insight-documents').addEventListener('click', event => {
      const button = event.target.closest('[data-insight-doc]');
      if (button) openDocument(button.dataset.insightDoc);
    });
    $('#insight-cards').addEventListener('click', event => {
      const button = event.target.closest('[data-insight-card-doc]');
      if (button) openDocument(button.dataset.insightCardDoc, Number(button.dataset.headingIndex));
    });
    $('#view-ledger').addEventListener('click', () => openDocument(data.library.find(doc => doc.path === '项目台账.md').id));
    $('#library-grid').addEventListener('click', event => {
      const button = event.target.closest('[data-doc-id]');
      if (button) openDocument(button.dataset.docId);
    });
    $$('.search-trigger').forEach(button => button.addEventListener('click', openSearch));
    $('[data-close-dialog]').addEventListener('click', () => $('#search-dialog').close());
    $('[data-close-document]').addEventListener('click', () => $('#document-dialog').close());
    $('#search-input').addEventListener('input', event => renderSearchResults(event.target.value));
    $('#search-results').addEventListener('click', event => {
      const button = event.target.closest('[data-search-doc]');
      if (!button) return;
      $('#search-dialog').close(); openDocument(button.dataset.searchDoc);
    });
    [$('#search-dialog'), $('#document-dialog')].forEach(dialog => dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
      }
    }));
    document.addEventListener('keydown', event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); openSearch();
      }
    });
  }

  initTheme();
  renderFocus();
  renderRhythm('weekly');
  renderProjects();
  renderInsights();
  renderRoutines();
  renderLibrary();
  bindEvents();
  initNavigation();
  $('#footer-path').textContent = '小飞侠 / 本地';
})();
