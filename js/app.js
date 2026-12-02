/* Main Application Controller: State, Routing, Persistence & Events */
(() => {
  const THEME_KEY = 'shiguang_theme_v1';

  const state = {
    view: 'home',
    auth: window.GitHubStore.getAuth(),
    site: window.SEED_DATA.site,
    entries: [],
    privateEntries: [],
    vaultRaw: [],
    vaultLockedCount: 0,
    reviews: [],
    allEntries: [],
    filters: { query: '', mood: 'all', tag: 'all', visibility: 'all', timeScope: 'all', date: '' },
    heatmapYear: 'recent',
    reviewFilter: 'all'
  };

  const $ = (sel) => document.querySelector(sel);
  // Draft images belong to one editor. Closing it discards its staged files.
  const draftImages = new WeakMap();
  let nextDraftImageId = 0;
  let studioSaving = false;

  async function resolveDraftImages(form, content, isPrivate) {
    const images = (draftImages.get(form) || []).filter(({ marker }) => content.includes(marker));
    if (isPrivate && images.length) {
      throw new Error('私密日记不支持上传图片。请删除正文里的待上传图片标记，再保存。');
    }
    for (const image of images) {
      // Keep completed uploads for a retry if the following save fails.
      if (!image.url) ({ url: image.url } = await window.GitHubStore.uploadImage(state.auth, image.file));
      content = content.replaceAll(image.marker, () => `![插图](${image.url})`);
    }
    return content;
  }

  function toast(msg, type = 'info') {
    const stack = $('#toast-stack');
    const el = document.createElement('div');
    el.className = `toast ${type === 'error' ? 'is-error' : type === 'success' ? 'is-success' : ''}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const btn = $('#theme-toggle');
    if (btn) btn.textContent = theme === 'dark' ? '☀' : '☾';
  }

  function rebuildEntries() {
    const merged = [
      ...state.entries.map((e) => ({ ...e, isPrivate: false })),
      ...state.privateEntries.map((e) => ({ ...e, isPrivate: true }))
    ];
    merged.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
    state.allEntries = merged;
  }

  async function decryptVault() {
    state.privateEntries = [];
    state.vaultLockedCount = 0;
    if (!state.auth || !state.vaultRaw.length) return;
    if (!state.auth.passphrase) {
      state.vaultLockedCount = state.vaultRaw.length;
      return;
    }
    for (const item of state.vaultRaw) {
      try {
        const plain = await window.VaultCrypto.decryptEntry(item, state.auth.passphrase);
        state.privateEntries.push(plain);
      } catch {
        state.vaultLockedCount++;
      }
    }
  }

  async function loadAllData() {
    const loaded = await window.GitHubStore.loadAll(state.auth);
    state.site = loaded.site;
    state.entries = Array.isArray(loaded.entries) ? loaded.entries : [];
    state.reviews = Array.isArray(loaded.reviews) ? loaded.reviews : [];
    state.reviews.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    state.vaultRaw = Array.isArray(loaded.vault) ? loaded.vault : [];
    await decryptVault();
    rebuildEntries();
    render();
  }

  function renderHeader() {
    const s = state.site || {};
    const p = s.profile || {};
    document.title = `${s.siteTitle || '拾光手账'} — ${p.name || '个人日志'}`;
    $('#brand-seal').textContent = p.monogram || (p.name || '拾').slice(0, 1);
    $('#brand-title').textContent = s.siteTitle || '拾光手账';
    $('#brand-sub').textContent = s.siteSubtitle || '';
    $('#footer-owner').textContent = `© ${new Date().getFullYear()} ${p.name || '我'} · Powered by GitHub Pages`;

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.nav === state.view);
    });

    const banner = $('#owner-banner');
    const authBtn = $('#auth-trigger');
    if (state.auth) {
      banner.classList.remove('hidden');
      const isLocal = state.auth.mode === 'local';
      $('#owner-status-dot').classList.toggle('is-local', isLocal);
      $('#owner-status-text').textContent = isLocal
        ? '本地试写模式（改动仅保存在本机浏览器）'
        : `已登录 @${state.auth.user.login} · 直连 ${state.auth.owner}/${state.auth.repo} (${state.auth.branch})`;
      authBtn.textContent = '⚙ 主人设置';
    } else {
      banner.classList.add('hidden');
      authBtn.textContent = '🔒 主人登录';
    }
  }

  function render() {
    renderHeader();
    const root = $('#app-main');
    if (state.view === 'home') root.innerHTML = window.ViewsHome.renderHome(state);
    else if (state.view === 'journal') root.innerHTML = window.ViewsJournal.renderJournal(state);
    else if (state.view === 'reviews') root.innerHTML = window.ViewsJournal.renderReviews(state);
    else if (state.view === 'now') root.innerHTML = window.ViewsHome.renderNow(state);
  }

  function showModal(html) {
    $('#modal-root').innerHTML = html;
    syncStudioPreview();
  }

  function closeModal() {
    $('#modal-root').innerHTML = '';
  }

  function offsetDateIso(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function updateStudioDateHint() {
    const input = $('#studio-date-input');
    const hint = $('#studio-date-hint');
    if (!input || !hint) return;
    const days = window.ViewsJournal.getPlanDaysAhead(input.value);
    if (days > 0) {
      hint.textContent = `✨ 未来日期（${days} 天后）：将自动标为「未来计划」，到期自动转为当日记录`;
      hint.style.color = 'var(--sage)';
    } else if (days < 0) {
      hint.textContent = `🕰 往日补记（${Math.abs(days)} 天前）`;
      hint.style.color = 'var(--ink-muted)';
    } else {
      hint.textContent = '☀ 今天';
      hint.style.color = 'var(--accent)';
    }
  }

  function syncStudioPreview() {
    const ta = $('#studio-textarea');
    const preview = $('#studio-preview');
    const counter = $('#studio-word-count');
    updateStudioDateHint();
    const dateInput = $('#studio-date-input');
    if (dateInput) dateInput.oninput = updateStudioDateHint;
    if (!ta || !preview) return;
    const update = () => {
      preview.innerHTML = window.MarkdownEngine.render(ta.value) || '<p style="color:var(--ink-muted)">右侧将实时预览你的 Markdown 排版效果…</p>';
      if (counter) counter.textContent = `${window.MarkdownEngine.countWords(ta.value)} 字`;
    };
    ta.oninput = update;
    update();
  }

  function fullBundle() {
    return { site: state.site, entries: state.entries, reviews: state.reviews, vault: state.vaultRaw };
  }

  async function persist(resourceName, payload, commitMsg) {
    const res = await window.GitHubStore.saveResource(state.auth, resourceName, payload, fullBundle(), commitMsg);
    if (res.localDisk) {
      toast(`已直接写入本地文件 ${res.path}（随时可发布到 GitHub）`, 'success');
    } else if (res.local) {
      toast('已保存到本机浏览器（本地试写模式）', 'success');
    } else {
      toast(`已同步至 GitHub · commit ${res.sha}`, 'success');
    }
  }

  function splitLines(raw, cols) {
    return String(raw || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => l.split('|').map((s) => s.trim()))
      .filter((parts) => parts.length >= cols);
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Click delegation
  document.addEventListener('click', async (e) => {
    if (studioSaving) {
      e.preventDefault();
      return;
    }
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      state.view = nav.dataset.nav;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (e.target.closest('[data-close-modal="button"]') || (e.target.dataset.closeModal === 'backdrop')) {
      closeModal();
      return;
    }

    const heatCell = e.target.closest('.heatmap-cell');
    if (heatCell && heatCell.dataset.date) {
      const cellDate = heatCell.dataset.date;
      const hasEntry = heatCell.dataset.hasEntry === '1';
      if (state.auth && !hasEntry) {
        const isFuture = window.ViewsJournal.getPlanDaysAhead(cellDate) > 0;
        showModal(
          window.ModalStudio.renderEntryStudio(
            {
              date: cellDate,
              content: isFuture ? '### 计划清单\n- [ ] \n- [ ] \n\n### 期待与提醒\n' : ''
            },
            state.auth
          )
        );
        return;
      }
      state.view = 'journal';
      state.filters.date = state.filters.date === cellDate ? '' : cellDate;
      render();
      return;
    }

    const quickDateBtn = e.target.closest('[data-quick-date]');
    if (quickDateBtn) {
      const input = $('#studio-date-input');
      if (input) {
        input.value = offsetDateIso(Number(quickDateBtn.dataset.quickDate || 0));
        updateStudioDateHint();
      }
      return;
    }

    const tagBtn = e.target.closest('[data-filter-tag]');
    if (tagBtn) {
      state.filters.tag = tagBtn.dataset.filterTag;
      render();
      return;
    }

    const revFilter = e.target.closest('[data-filter-review]');
    if (revFilter) {
      state.reviewFilter = revFilter.dataset.filterReview;
      render();
      return;
    }

    const openEntry = e.target.closest('[data-open-entry]');
    if (openEntry) {
      const item = state.allEntries.find((x) => x.id === openEntry.dataset.openEntry);
      if (item) showModal(window.ModalReader.renderEntryReader(item, state.auth));
      return;
    }

    const openReview = e.target.closest('[data-open-review]');
    if (openReview) {
      const item = state.reviews.find((x) => x.id === openReview.dataset.openReview);
      if (item) showModal(window.ModalReader.renderReviewReader(item, state.auth));
      return;
    }

    const insertBtn = e.target.closest('[data-md-insert]');
    if (insertBtn) {
      const ta = $('#studio-textarea');
      if (ta) {
        const snippet = insertBtn.dataset.mdInsert.replace(/\\n/g, '\n');
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(end);
        ta.focus();
        ta.dispatchEvent(new Event('input'));
      }
      return;
    }

    if (e.target.id === 'btn-pull-recent-entries') {
      const ta = $('#studio-textarea');
      if (ta) {
        const summary = state.allEntries
          .filter((x) => !x.isPrivate)
          .slice(0, 10)
          .map((x) => `- **${x.date}** ${x.title}（${window.ViewsJournal.getMood(x.mood).label}）`)
          .join('\n');
        ta.value += `\n\n### 近期公开日记索引\n${summary || '- 暂无近期公开日记'}\n`;
        ta.dispatchEvent(new Event('input'));
        toast('已插入近期公开日记提要');
      }
      return;
    }

    if (e.target.id === 'btn-local-demo-login') {
      const pass = document.querySelector('#github-auth-form [name="passphrase"]')?.value || '';
      state.auth = window.GitHubStore.loginLocalDemo({ passphrase: pass });
      closeModal();
      await loadAllData();
      toast('已进入本地试写模式，现在可以直接编辑体验！', 'success');
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'open-auth') showModal(window.ModalOwner.renderAuthModal(state));
    else if (action === 'clear-date-filter') { state.filters.date = ''; render(); }
    else if (action === 'new-entry') showModal(window.ModalStudio.renderEntryStudio({}, state.auth));
    else if (action === 'new-entry-past') {
      showModal(window.ModalStudio.renderEntryStudio({ date: offsetDateIso(-1) }, state.auth));
      setTimeout(() => $('#studio-date-input')?.focus(), 40);
    } else if (action === 'new-entry-date') {
      const d = actionEl.dataset.date;
      const isFuture = window.ViewsJournal.getPlanDaysAhead(d) > 0;
      showModal(
        window.ModalStudio.renderEntryStudio(
          { date: d, content: isFuture ? '### 计划清单\n- [ ] \n- [ ] \n' : '' },
          state.auth
        )
      );
    } else if (action === 'new-entry-prompt') showModal(window.ModalStudio.renderEntryStudio({ content: `> ${actionEl.dataset.prompt}\n\n` }, state.auth));
    else if (action === 'edit-entry') {
      const item = state.allEntries.find((x) => x.id === actionEl.dataset.id);
      if (item) showModal(window.ModalStudio.renderEntryStudio(item, state.auth));
    } else if (action === 'delete-entry') {
      if (!confirm('确定永久删除这篇日常记录吗？')) return;
      const id = actionEl.dataset.id;
      const wasPrivate = state.privateEntries.some((x) => x.id === id);
      try {
        if (wasPrivate) {
          state.vaultRaw = state.vaultRaw.filter((x) => x.id !== id);
          state.privateEntries = state.privateEntries.filter((x) => x.id !== id);
          rebuildEntries();
          await persist('vault', state.vaultRaw, `journal: delete private entry ${id}`);
        } else {
          state.entries = state.entries.filter((x) => x.id !== id);
          rebuildEntries();
          await persist('entries', state.entries, `journal: delete entry ${id}`);
        }
        closeModal();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    } else if (action === 'new-review') {
      showModal(window.ModalStudio.renderReviewStudio({ type: actionEl.dataset.reviewType || 'weekly' }));
    } else if (action === 'edit-review') {
      const item = state.reviews.find((x) => x.id === actionEl.dataset.id);
      if (item) showModal(window.ModalStudio.renderReviewStudio(item));
    } else if (action === 'delete-review') {
      if (!confirm('确定删除这篇阶段总结吗？')) return;
      const id = actionEl.dataset.id;
      try {
        state.reviews = state.reviews.filter((x) => x.id !== id);
        await persist('reviews', state.reviews, `review: delete ${id}`);
        closeModal();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    } else if (action === 'edit-profile') showModal(window.ModalOwner.renderProfileModal(state.site));
    else if (action === 'edit-now') showModal(window.ModalOwner.renderNowModal(state.site));
    else if (action === 'logout') {
      window.GitHubStore.clearAuth();
      state.auth = null;
      state.privateEntries = [];
      state.vaultLockedCount = 0;
      closeModal();
      await loadAllData();
      toast('已安全退出主人登录');
    } else if (action === 'export-json') {
      downloadFile(`shiguang-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ ...fullBundle(), decryptedPrivate: state.privateEntries }, null, 2), 'application/json');
    } else if (action === 'export-markdown') {
      const md = [
        `# ${state.site.siteTitle} 导出备份\n`,
        '## 每日记录\n',
        ...state.allEntries.map((x) => `### ${x.date} · ${x.title}${x.isPrivate ? ' [私密]' : ''}\n\n${x.content}\n`),
        '\n## 阶段总结\n',
        ...state.reviews.map((r) => `### ${r.period} · ${r.title}\n\n${r.content}\n`)
      ].join('\n');
      downloadFile(`shiguang-journal-${new Date().toISOString().slice(0, 10)}.md`, md, 'text/markdown');
    }
  });

  // Search & filters & image upload
  document.addEventListener('input', (e) => {
    if (e.target.id === 'journal-search') {
      state.filters.query = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = $('#journal-search');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    }
  });

  document.addEventListener('change', async (e) => {
    if (e.target.id === 'journal-mood-filter') { state.filters.mood = e.target.value; render(); }
    else if (e.target.id === 'journal-vis-filter') { state.filters.visibility = e.target.value; render(); }
    else if (e.target.id === 'journal-time-filter') { state.filters.timeScope = e.target.value; render(); }
    else if (e.target.id === 'heatmap-year-select') { state.heatmapYear = e.target.value; render(); }
    else if (e.target.id === 'studio-image-upload' && e.target.files?.[0]) {
      const input = e.target;
      const file = input.files[0];
      input.value = '';
      const form = input.closest('#entry-studio-form, #review-studio-form');
      const ta = form?.querySelector('#studio-textarea');
      if (!ta || studioSaving || !state.auth) return;
      if (form.elements.isPrivate?.checked) {
        toast('私密日记不支持上传图片。未上传任何文件。', 'error');
        return;
      }
      const images = draftImages.get(form) || [];
      const marker = `【待上传图片 ${++nextDraftImageId}】`;
      images.push({ marker, file });
      draftImages.set(form, images);
      ta.value += `\n${marker}\n`;
      ta.dispatchEvent(new Event('input'));
      toast('图片已暂存，保存公开内容时才会上传。');
    }
  });

  // Form submissions
  document.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (studioSaving) return;
    const form = e.target;
    const fd = new FormData(form);

    if (form.id === 'github-auth-form') {
      const btn = $('#auth-submit-btn');
      btn.disabled = true;
      btn.textContent = '正在验证权限…';
      try {
        state.auth = await window.GitHubStore.verifyGitHubLogin({
          owner: fd.get('owner'),
          repo: fd.get('repo'),
          branch: fd.get('branch'),
          token: fd.get('token'),
          passphrase: fd.get('passphrase')
        });
        closeModal();
        await loadAllData();
        toast(`欢迎回来，@${state.auth.user.login}！`, 'success');
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = '验证并连接 GitHub 仓库';
      }
      return;
    }

    if (form.id === 'entry-studio-form') {
      studioSaving = true;
      form.inert = true;
      const btn = $('#studio-save-btn');
      btn.disabled = true;
      btn.textContent = '同步中…';
      try {
        const editId = form.dataset.editId;
        const wasPrivate = form.dataset.wasPrivate === '1';
        const isPrivate = fd.get('isPrivate') === 'on';
        const nowIso = new Date().toISOString();
        const existing = state.allEntries.find((x) => x.id === editId);

        const entry = {
          id: editId || `entry-${fd.get('date')}-${Math.random().toString(36).slice(2, 6)}`,
          date: String(fd.get('date')),
          title: String(fd.get('title')).trim(),
          mood: String(fd.get('mood') || 'calm'),
          energy: Number(fd.get('energy') || 4),
          weather: String(fd.get('weather') || '').trim(),
          tags: String(fd.get('tags') || '').split(/[,，]/).map((s) => s.trim()).filter(Boolean),
          pinned: fd.get('pinned') === 'on',
          content: await resolveDraftImages(form, String(fd.get('content')), isPrivate),
          createdAt: existing?.createdAt || nowIso,
          updatedAt: nowIso
        };

        if (isPrivate) {
          let pass = state.auth?.passphrase;
          if (!pass) {
            pass = prompt('请设置私密日记加密口令（至少 4 位，用于 AES-256 加密，请牢记）：') || '';
            if (pass.length < 4) throw new Error('口令至少需要 4 位字符');
            state.auth.passphrase = pass;
            window.GitHubStore.saveAuth(state.auth);
          }
          const cipherObj = await window.VaultCrypto.encryptEntry(entry, pass);
          state.vaultRaw = [cipherObj, ...state.vaultRaw.filter((x) => x.id !== entry.id)];
          state.privateEntries = [{ ...entry, isPrivate: true }, ...state.privateEntries.filter((x) => x.id !== entry.id)];
          if (editId && !wasPrivate) {
            state.entries = state.entries.filter((x) => x.id !== entry.id);
            await persist('entries', state.entries, `journal: move ${entry.id} to private vault`);
          }
          rebuildEntries();
          await persist('vault', state.vaultRaw, `vault: save private entry ${entry.date}`);
        } else {
          state.entries = [entry, ...state.entries.filter((x) => x.id !== entry.id)];
          if (editId && wasPrivate) {
            state.vaultRaw = state.vaultRaw.filter((x) => x.id !== entry.id);
            state.privateEntries = state.privateEntries.filter((x) => x.id !== entry.id);
            await persist('vault', state.vaultRaw, `vault: move ${entry.id} to public`);
          }
          rebuildEntries();
          await persist('entries', state.entries, `journal: ${editId ? 'update' : 'add'} ${entry.date} ${entry.title}`);
        }
        closeModal();
        state.view = 'journal';
        render();
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = '保存并同步';
      } finally {
        form.inert = false;
        studioSaving = false;
      }
      return;
    }

    if (form.id === 'review-studio-form') {
      studioSaving = true;
      form.inert = true;
      const btn = $('#studio-save-btn');
      btn.disabled = true;
      btn.textContent = '同步中…';
      try {
        const editId = form.dataset.editId;
        const nowIso = new Date().toISOString();
        const existing = state.reviews.find((x) => x.id === editId);
        const review = {
          id: editId || `review-${fd.get('date')}-${Math.random().toString(36).slice(2, 6)}`,
          type: String(fd.get('type') || 'weekly'),
          period: String(fd.get('period') || '').trim(),
          date: String(fd.get('date')),
          title: String(fd.get('title')).trim(),
          keywords: String(fd.get('keywords') || '').split(/[,，]/).map((s) => s.trim()).filter(Boolean),
          scores: {
            growth: Number(fd.get('score_growth') || 4),
            health: Number(fd.get('score_health') || 4),
            mindset: Number(fd.get('score_mindset') || 4),
            output: Number(fd.get('score_output') || 4)
          },
          content: await resolveDraftImages(form, String(fd.get('content')), false),
          createdAt: existing?.createdAt || nowIso,
          updatedAt: nowIso
        };
        state.reviews = [review, ...state.reviews.filter((x) => x.id !== review.id)];
        state.reviews.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        await persist('reviews', state.reviews, `review: ${editId ? 'update' : 'add'} ${review.period}`);
        closeModal();
        state.view = 'reviews';
        render();
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = '保存并同步';
      } finally {
        form.inert = false;
        studioSaving = false;
      }
      return;
    }

    if (form.id === 'profile-editor-form') {
      try {
        state.site = {
          ...state.site,
          siteTitle: String(fd.get('siteTitle')).trim(),
          siteSubtitle: String(fd.get('siteSubtitle')).trim(),
          profile: {
            name: String(fd.get('name')).trim(),
            monogram: String(fd.get('monogram')).trim() || String(fd.get('name')).trim().slice(0, 1),
            avatarUrl: String(fd.get('avatarUrl')).trim(),
            role: String(fd.get('role')).trim(),
            location: String(fd.get('location')).trim(),
            status: String(fd.get('status')).trim(),
            motto: String(fd.get('motto')).trim(),
            bio: String(fd.get('bio')),
            tags: String(fd.get('tags')).split(/[,，]/).map((s) => s.trim()).filter(Boolean),
            skills: splitLines(fd.get('skills'), 2).map(([name, desc]) => ({ name, desc })),
            milestones: splitLines(fd.get('milestones'), 3).map(([year, title, desc]) => ({ year, title, desc })),
            links: splitLines(fd.get('links'), 2).map(([label, url]) => ({ label, url }))
          }
        };
        await persist('site', state.site, 'profile: update personal intro');
        closeModal();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
      return;
    }

    if (form.id === 'now-editor-form') {
      try {
        state.site = {
          ...state.site,
          now: {
            updatedAt: new Date().toISOString().slice(0, 10),
            focus: String(fd.get('focus')).trim(),
            goals: splitLines(fd.get('goals'), 2).map(([title, progress, status], i) => ({
              id: `g${i + 1}`,
              title,
              progress: Math.min(100, Math.max(0, Number(progress) || 0)),
              status: status || '进行中'
            })),
            favorites: splitLines(fd.get('favorites'), 2).map(([type, title, note]) => ({ type, title, note: note || '' }))
          }
        };
        await persist('site', state.site, 'now: update goals and favorites');
        closeModal();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    }
  });

  // Keyboard shortcuts: Ctrl+S inside studio, Esc to close modal
  document.addEventListener('keydown', (e) => {
    if (studioSaving) return;
    if (e.key === 'Escape') closeModal();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      const studioForm = $('#entry-studio-form') || $('#review-studio-form');
      if (studioForm) {
        e.preventDefault();
        studioForm.requestSubmit();
      }
    }
  });

  // Init
  const savedTheme = localStorage.getItem(THEME_KEY) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);
  $('#theme-toggle')?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  loadAllData();
})();
