(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const state = { snapshot: null, history: null, draft: null, days: null, pending: null, pendingTimer: 0, lastEntries: [], toastTimer: 0, editingId: null, view: 'chat', weekNeedsRefresh: false };
  const safeNumber = (value) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
  const fmt = (value) => { const n = safeNumber(value); return n === null ? '—' : Math.round(n).toLocaleString('zh-CN'); };
  const showToast = (text) => { const node = $('toast'); node.textContent = text; node.classList.add('show'); clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => node.classList.remove('show'), 2600); };
  const send = (action, params = {}, label = null) => {
    if (state.pending) { showToast('正在处理上一项，请稍候'); return false; }
    if (!window.Health || typeof window.Health.send !== 'function') { showToast('手机健康服务暂不可用'); return false; }
    state.pending = action;
    setBusy(true, label || (action === 'camera' || action === 'gallery' ? '等待照片返回…' : action === 'chat' || action === 'voice' ? '正在整理…' : '正在同步…'));
    try { window.Health.send(JSON.stringify({ action, params })); }
    catch (_) { clearPending(); showToast('没有连接到手机健康服务'); return false; }
    // Host callbacks are asynchronous. This releases the UI if the host rejects silently.
    clearTimeout(state.pendingTimer);
    state.pendingTimer = setTimeout(() => { if (state.pending === action) { clearPending(); showToast('服务没有响应，请先核对明细'); } }, action === 'camera' || action === 'gallery' ? 180000 : 75000);
    return true;
  };
  const openSettings = () => {
    if (!window.Health || typeof window.Health.send !== 'function') { showToast('手机健康服务暂不可用'); return; }
    try { window.Health.send(JSON.stringify({ action: 'settings', params: {} })); }
    catch (_) { showToast('设置暂不可用，请稍后重试'); }
  };
  const loadWeek = () => {
    state.days = null;
    $('weekAvg').textContent = '—';
    if (state.pending) { state.weekNeedsRefresh = true; return; }
    state.weekNeedsRefresh = false;
    send('week', {}, '正在加载七天趋势…');
  };
  const setBusy = (busy, text) => { $('loadingState').hidden = !busy; if (text) $('loadingText').textContent = text; $('sendBtn').disabled = busy || !$('messageInput').value.trim(); ['cameraBtn','galleryBtn','voiceBtn','confirmDraft','undoBtn'].forEach((id) => { const node = $(id); if (node) node.setAttribute('aria-busy', String(busy)); }); };
  const clearPending = () => { clearTimeout(state.pendingTimer); state.pending = null; setBusy(false); };
  const renderBudget = () => {
    const s = state.snapshot;
    if (!s) return;
    $('dateLabel').textContent = s.date ? `${s.date} · ${s.trial ? '演示账本' : '今日'}` : '今天 · 手机记录';
    $('detailDate').textContent = s.date || '今天';
    $('intakeValue').textContent = fmt(s.intake);
    $('burnValue').textContent = fmt(s.expenditure);
    $('stepsValue').textContent = fmt(s.steps);
    $('detailIntake').textContent = s.intake == null ? '—' : `${fmt(s.intake)} 千卡`;
    const lo = safeNumber(s.minDeficit), hi = safeNumber(s.maxDeficit), intake = safeNumber(s.intake), exp = safeNumber(s.expenditure);
    $('goalValue').textContent = lo !== null && hi !== null ? `${fmt(lo)}–${fmt(hi)} 千卡` : '未设置';
    $('detailGoal').textContent = lo !== null && hi !== null ? `${fmt(lo)}–${fmt(hi)}` : '未设置';
    if (exp !== null && intake !== null && lo !== null && hi !== null) {
      const left = exp - hi - intake, right = exp - lo - intake;
      $('budgetValue').innerHTML = `${fmt(Math.max(0, left))}–${fmt(Math.max(0, right))} <small>千卡</small>`;
      $('budgetCaption').textContent = right < 0 ? `已超过目标摄入上限约 ${fmt(-right)} 千卡` : left < 0 ? `预算下限已到，仍可安排约 ${fmt(right)} 千卡` : '按预计全天消耗与个人目标计算';
      const ratio = exp > 0 ? Math.max(0, Math.min(1, intake / exp)) : 0;
      $('ringProgress').style.strokeDashoffset = String(270 * (1 - ratio));
    } else {
      $('budgetValue').innerHTML = '— <small>千卡</small>';
      $('budgetCaption').textContent = exp === null ? '补充预计全天消耗后显示剩余预算' : '同步摄入与个人目标后显示剩余预算';
    }
    renderEntries(s.entries);
    renderFavorites(s.entries);
    if (lo !== null) $('minDeficit').value = String(lo); else $('minDeficit').value = '';
    if (hi !== null) $('maxDeficit').value = String(hi); else $('maxDeficit').value = '';
  };
  const renderEntries = (entries) => {
    const list = $('entryList');
    if (!Array.isArray(entries)) { list.innerHTML = '<div class="empty-state">同步后会显示今天的记录。</div>'; state.lastEntries = []; return; }
    state.lastEntries = entries.slice();
    if (!entries.length) { list.innerHTML = '<div class="empty-state">今天还没有摄入记录。</div>'; return; }
    list.replaceChildren(...entries.map((entry) => {
      const row = document.createElement('div'); row.className = 'entry-row';
      const symbol = document.createElement('span'); symbol.className = 'entry-symbol'; symbol.textContent = '•';
      const main = document.createElement('div'); main.className = 'entry-main';
      const name = document.createElement('strong'); name.textContent = entry.name || '未命名食物';
      const detail = document.createElement('span'); detail.textContent = `${entry.grams == null ? '份量未记录' : `${fmt(entry.grams)} 克`}${entry.count == null ? '' : ` · ${fmt(entry.count)} 份`}`;
      main.append(name, detail);
      const kcal = document.createElement('div'); kcal.className = 'entry-kcal';
      const value = document.createElement('strong'); value.textContent = entry.kcal == null ? '—' : fmt(entry.kcal);
      const unit = document.createElement('span'); unit.textContent = '千卡'; kcal.append(value, unit);
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'edit-entry'; edit.setAttribute('aria-label', `修改${entry.name || '记录'}`); edit.textContent = '···';
      edit.addEventListener('click', () => openEntryEdit(entry));
      row.append(symbol, main, kcal, edit); return row;
    }));
  };
  const renderFavorites = (entries) => {
    if (!Array.isArray(entries) || !entries.length) { $('favoriteRow').hidden = true; return; }
    const candidates = entries.filter((item) => item.id && item.name).slice(-5).reverse();
    if (!candidates.length) { $('favoriteRow').hidden = true; return; }
    $('favoriteRow').hidden = false;
    $('favoriteList').replaceChildren(...candidates.map((entry) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'favorite-chip'; button.textContent = `＋ ${entry.name}`;
      button.addEventListener('click', () => send('favorite', { id: entry.id }, '正在复用…'));
      return button;
    }));
  };
  const renderHistory = (history) => {
    if (!Array.isArray(history)) return;
    state.history = history.slice();
    const list = $('historyList'); list.replaceChildren();
    history.forEach((item) => {
      if (!item || (item.role !== 'user' && item.role !== 'assistant') || typeof item.text !== 'string') return;
      const bubble = document.createElement('div'); bubble.className = `message ${item.role}`; bubble.textContent = item.text; list.append(bubble);
    });
    const hasMessages = list.childElementCount > 0;
    $('chatIntro').hidden = hasMessages;
    $('historyHeading').hidden = !hasMessages;
    list.scrollTop = list.scrollHeight;
    if (hasMessages) requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
  };
  const renderDraft = (draft) => {
    state.draft = draft || null;
    $('draftCard').hidden = !draft;
    if (!draft) return;
    $('draftName').value = draft.name == null ? '' : String(draft.name);
    $('draftGrams').value = draft.grams == null ? '' : String(draft.grams);
    $('draftKcal').value = draft.kcal == null ? '' : String(draft.kcal);
    $('draftCount').value = draft.count == null ? '' : String(draft.count);
    const noteParts = [];
    if (Array.isArray(draft.questions) && draft.questions.length) noteParts.push(draft.questions.join(' '));
    if (typeof draft.reference === 'string' && draft.reference.trim()) noteParts.push(draft.reference.trim());
    document.querySelector('.draft-note').textContent = noteParts.length ? noteParts.join(' ') : '请核对实际吃下的份量，修改克重会同步换算热量。';
    requestAnimationFrame(() => $('draftCard').scrollIntoView({ block: 'center' }));
  };
  $('draftGrams').addEventListener('input', () => {
    const d = state.draft;
    if (!d || !$('draftGrams').value.trim()) return;
    const grams = Number($('draftGrams').value);
    let factor = d.kcal != null && d.grams > 0 ? d.kcal / d.grams : null;
    if (d.energy != null && / g$/.test(d.basis) && parseFloat(d.basis) > 0) {
      factor = d.energy / (d.unit === 'kJ' ? 4.184 : 1) / parseFloat(d.basis);
    }
    if (factor !== null && grams > 0) $('draftKcal').value = String(Math.round(grams * factor));
  });
  const renderWeek = (days) => {
    state.days = Array.isArray(days) ? days : null;
    if (!state.days) return;
    const valid = state.days.filter((day) => day && (!Array.isArray(day.entries) || day.entries.length > 0) && safeNumber(day.intake) !== null);
    const avg = valid.length ? valid.reduce((sum, day) => sum + Number(day.intake), 0) / valid.length : null;
    $('weekAvg').textContent = avg === null ? '—' : fmt(avg);
    const foot = document.querySelector('.chart-footnote');
    const s = state.snapshot;
    const count = s && s.countedDays;
    const delta = s && s.cumulativeDeficitKcal;
    foot.textContent = '近 7 天有 ' + valid.length + ' 天记录饮食，空白日不计入均值。' +
      (count ? '按有摄入和消耗的 ' + count + ' 天估算，账面' +
        (delta < 0 ? '盈余 ' : '缺口 ') + fmt(Math.abs(delta)) + ' 千卡。未完成的一天也可能计入，不能视为实际减重。' : '还没有可计算差值的日期。');
    const currentWeight = safeNumber(state.snapshot && state.snapshot.weightKg);
    const weights = state.days.map((d) => safeNumber(d && d.weightKg)).filter((n) => n !== null);
    $('weekWeight').textContent = currentWeight !== null ? currentWeight.toFixed(1) : weights.length ? weights[weights.length - 1].toFixed(1) : '—';
    const fats = state.days.map((d) => safeNumber(d && d.bodyFat)).filter((n) => n !== null);
    const currentFat = safeNumber(state.snapshot && state.snapshot.bodyFat);
    $('weekFat').textContent = currentFat !== null ? `${currentFat.toFixed(1)}%` : fats.length ? `${fats[fats.length - 1].toFixed(1)}%` : '—';
    const activity = state.days.map((d) => safeNumber(d && d.activeKcal)).filter((n) => n !== null);
    const currentActivity = safeNumber(state.snapshot && state.snapshot.activeKcal);
    $('weekActivity').textContent = currentActivity !== null ? `${fmt(currentActivity)} 千卡` : activity.length ? `${fmt(activity.reduce((a,b)=>a+b,0) / activity.length)} 千卡 / 日` : '暂无记录';
    const max = Math.max(1, ...valid.map((d) => Number(d.intake)));
    const chart = $('barChart'); const labels = $('chartDays'); chart.replaceChildren(); labels.replaceChildren();
    if (!state.days.length) { chart.innerHTML = '<div class="chart-empty">暂无七天记录</div>'; return; }
    state.days.slice(-7).forEach((day, i, arr) => {
      const col = document.createElement('div'); col.className = 'bar-column';
      const recorded = day && day.entries && day.entries.length > 0;
      const val = document.createElement('span'); val.className = 'bar-value'; val.textContent = recorded ? fmt(day.intake) : '—';
      const bar = document.createElement('i'); bar.className = `bar${i === arr.length - 1 ? ' today' : ''}`;
      const value = recorded ? safeNumber(day.intake) : null; bar.style.height = value === null ? '1px' : `${Math.max(6, Math.round(value / max * 79))}px`;
      bar.title = day && day.date ? `${day.date} · ${day.intake} 千卡` : '无记录';
      col.append(val, bar); chart.append(col);
      const lab = document.createElement('span'); lab.textContent = day && day.date ? day.date.slice(-5).replace('-', '/') : `第${i+1}天`; labels.append(lab);
    });
  };
  const setView = (name) => {
    state.view = name;
    document.querySelectorAll('.view-tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.view === name));
    [['chat','chatView'],['today','todayView'],['week','weekView']].forEach(([key,id]) => { $(id).hidden = key !== name; $(id).classList.toggle('active', key === name); });
    if (name === 'week') loadWeek();
  };
  const openEntryEdit = (entry) => { state.editingId = entry.id; $('editName').value = entry.name || ''; $('editGrams').value = entry.grams == null ? '' : entry.grams; $('editKcal').value = entry.kcal == null ? '' : entry.kcal; $('editDialog').showModal(); };
  const closeDialog = (id) => $(id).close();
  const parseOptional = (id) => { const value = $(id).value.trim(); return value === '' ? null : Number(value); };

  window.receive = (result) => {
    if (!result || typeof result !== 'object') return;
    const action = result.action || state.pending;
    // Responses carry the operation actually executed, e.g. "chat" → "update".
    clearPending();
    if (action === 'photo' && result.ok) $('messageInput').value = '';
    if (state.view === 'week' && state.weekNeedsRefresh && !state.pending) loadWeek();
    if (typeof result.configured === 'boolean') $('configuredNotice').hidden = result.configured;
    if (result.history !== undefined) renderHistory(result.history);
    if (result.snapshot) {
      const switched = state.snapshot && result.snapshot.trial !== state.snapshot.trial;
      state.snapshot = result.snapshot;
      if (switched) { state.days = null; setView('chat'); window.scrollTo(0,0); }
      renderBudget();
    }
    if (result.days !== undefined) renderWeek(result.days);
    if (result.draft !== undefined) renderDraft(result.draft);
    if (result.history === undefined && result.reply && typeof result.reply === 'string') {
      const history = state.history ? state.history.slice() : [];
      history.push({ role: 'assistant', text: result.reply }); renderHistory(history);
    }
    if (result.ok === false) {
      showToast(result.error || (action === 'camera' || action === 'gallery' ? '照片操作已取消' : '操作未完成，请稍后重试'));
      return;
    }
    const canUndo = typeof result.canUndo === 'boolean' ? result.canUndo : result.snapshot && result.snapshot.canUndo;
    if (typeof canUndo === 'boolean') $('undoBtn').disabled = !canUndo;
    if (action === 'undo') showToast('撤销请求已处理');
    else if (action === 'update') { closeDialog('editDialog'); showToast('修改已提交'); }
    else if (action === 'goal') { closeDialog('goalDialog'); showToast('目标已提交'); }
    else if (action === 'activity' || action === 'body') { closeDialog('activityDialog'); showToast('更新已提交'); }
    else if (action === 'log') { renderDraft(null); showToast('记录已提交'); }
    else if (action === 'dismiss') renderDraft(null);
  };
  window.voiceText = (text) => { if (typeof text !== 'string') return; $('messageInput').value = text; $('messageInput').dispatchEvent(new Event('input')); $('messageInput').focus(); };
  window.openView = (name) => { if (name === 'week' || name === 'today' || name === 'chat') setView(name); };

  $('messageInput').addEventListener('input', (event) => { const el = event.currentTarget; el.style.height = 'auto'; el.style.height = `${Math.min(62, el.scrollHeight)}px`; $('sendBtn').disabled = !!state.pending || !el.value.trim(); });
  const sendChat = () => { const text = $('messageInput').value.trim(); if (!text || !send('chat', { text })) return; $('messageInput').value = ''; $('messageInput').style.height = 'auto'; };
  $('sendBtn').addEventListener('click', sendChat);
  $('messageInput').addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendChat(); } });
  $('cameraBtn').addEventListener('click', () => send('camera', { text: $('messageInput').value.trim() }, '等待相机返回…'));
  $('galleryBtn').addEventListener('click', () => send('gallery', { text: $('messageInput').value.trim() }, '等待相册返回…'));
  $('voiceBtn').addEventListener('click', () => send('voice', {}, '正在等待语音…'));
  $('settingsBtn').addEventListener('click', openSettings);
  $('configureBtn').addEventListener('click', openSettings);
  $('weekRefresh').addEventListener('click', loadWeek);
  document.querySelectorAll('.view-tab').forEach((tab) => tab.addEventListener('click', () => setView(tab.dataset.view)));
  $('foodLookupBtn').addEventListener('click', () => {
    $('lookupReplaceWarning').hidden = !state.draft;
    $('foodLookupDialog').showModal();
    $('lookupName').focus();
  });
  $('closeFoodLookup').addEventListener('click', () => $('foodLookupDialog').close());
  document.querySelectorAll('[data-food-name]').forEach((button) => button.addEventListener('click', () => {
    $('lookupName').value = button.dataset.foodName;
    $('lookupName').focus();
  }));
  $('foodLookupForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('lookupName').value.trim(), grams = parseOptional('lookupGrams');
    if (!name || grams === null || grams <= 0) { showToast('请填写食物名称和正数克数'); return; }
    if (send('lookup', { name, grams }, '正在查食物库…')) $('foodLookupDialog').close();
  });
  $('goalBtn').addEventListener('click', () => $('goalDialog').showModal());
  $('activityBtn').addEventListener('click', () => { const s = state.snapshot || {}; $('activityExpenditure').value = s.expenditure ?? ''; $('activitySteps').value = s.steps ?? ''; $('activityKcal').value = s.activeKcal ?? ''; $('bodyWeight').value = s.weightKg ?? ''; $('bodyFat').value = s.bodyFat ?? ''; $('activityDialog').showModal(); });
  $('closeEdit').addEventListener('click', () => closeDialog('editDialog'));
  $('closeGoal').addEventListener('click', () => closeDialog('goalDialog'));
  $('closeActivity').addEventListener('click', () => closeDialog('activityDialog'));
  let editRate = null, kcalTouched = false;
  $('editForm').addEventListener('submit', (event) => { event.preventDefault(); const grams = parseOptional('editGrams'), kcal = parseOptional('editKcal'), name = $('editName').value.trim(); if (!state.editingId || !name || grams === null || kcal === null || grams < 0 || kcal < 0) { showToast('请补全名称、份量和热量'); return; } send('update', { id: state.editingId, name, grams, kcal }); });
  $('editGrams').addEventListener('input', () => { const grams = parseOptional('editGrams'); if (!kcalTouched && grams !== null && editRate !== null) $('editKcal').value = String(Math.round(grams * editRate)); });
  $('editKcal').addEventListener('input', () => { kcalTouched = true; });
  const baseOpenEntryEdit = openEntryEdit;
  // Keep the source entry's calorie density while editing grams; manual kcal edits take precedence.
  window.openEntryEdit = baseOpenEntryEdit;
  document.querySelectorAll('.entry-list').forEach((list) => list.addEventListener('click', (event) => {
    const button = event.target.closest('.edit-entry'); if (!button) return;
    const row = button.closest('.entry-row'); const index = Array.from(row.parentElement.children).indexOf(row); const entry = state.lastEntries[index];
    if (entry) { editRate = safeNumber(entry.grams) > 0 && safeNumber(entry.kcal) !== null ? Number(entry.kcal) / Number(entry.grams) : null; kcalTouched = false; }
  }, true));
  $('goalForm').addEventListener('submit', (event) => { event.preventDefault(); const minDeficit = parseOptional('minDeficit'), maxDeficit = parseOptional('maxDeficit'); if (minDeficit === null || maxDeficit === null || minDeficit < 0 || maxDeficit < minDeficit) { showToast('请填写有效的缺口范围'); return; } send('goal', { minDeficit, maxDeficit }); });
  $('activityForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const exp = parseOptional('activityExpenditure'), steps = parseOptional('activitySteps'), activeKcal = parseOptional('activityKcal'), weightKg = parseOptional('bodyWeight'), bodyFat = parseOptional('bodyFat');
    const activity = {}, body = {}, original = state.snapshot || {};
    for(const [k,v] of Object.entries({expenditure:exp,steps,activeKcal})) if(v !== null && v !== original[k]) activity[k] = v;
    for(const [k,v] of Object.entries({weightKg,bodyFat})) if(v !== null && v !== original[k]) body[k] = v;
    if (!Object.keys(activity).length && !Object.keys(body).length) { closeDialog('activityDialog'); return; }
    if (Object.keys(activity).length && Object.keys(body).length) { if (send('activity', activity)) { // Body is sent only after activity callback to avoid overlapping requests.
      const previous = window.receive; window.receive = (result) => { window.receive = previous; previous(result); if (result && result.ok !== false) send('body', body); };
    } }
    else if (Object.keys(activity).length) send('activity', activity);
    else send('body', body);
  });
  $('confirmDraft').addEventListener('click', () => {
    if (!state.draft) return;
    const name = $('draftName').value.trim(), grams = parseOptional('draftGrams'), kcal = parseOptional('draftKcal'), count = parseOptional('draftCount');
    if (!name || grams === null || kcal === null || grams <= 0 || kcal < 0) { showToast('请补全食物名称、正数份量和热量'); return; }
    const params = { name, grams, kcal }; if (count !== null) params.count = count; if (state.draft.draftId != null) params.draftId = state.draft.draftId;
    send('log', params, '正在提交记录…');
  });
  $('editDraft').addEventListener('click', () => { $('draftName').focus(); $('draftName').scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  $('dismissDraft').addEventListener('click', () => send('dismiss', {}));
  $('undoBtn').addEventListener('click', () => send('undo', {}, '正在撤销…'));

  // The host owns all storage. Request only today's current snapshot at launch.
  send('today');
})();
