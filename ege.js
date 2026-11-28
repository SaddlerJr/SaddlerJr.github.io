// Трекер подготовки к ЕГЭ: вкладки «Дашборд ЕГЭ», «Пробники», «Статистика».
// Данные хранятся в localStorage под ключом 'ege_tracker'.

const EGE_KEY = 'ege_tracker';

const EGE_SUBJECTS = [
    { id: 'phys', name: 'Физика', tasks: 26, maxPrimary: 45, prev: 86 },
    { id: 'rus', name: 'Русский язык', tasks: 27, maxPrimary: 50, prev: 86 }
];

const EGE_STATUSES = ['Не начато', 'Изучаю', 'Изучено', 'Закреплено'];
// Порядковая шкала одного оттенка (проверена на тёмном фоне): чем светлее — тем дальше продвинулись.
const EGE_STATUS_COLORS = ['#475569', '#1b64be', '#338ced', '#9dc8f7'];
const EGE_LINE_COLOR = '#338ced';

function egeDefaultSubject(subj) {
    return {
        prev: subj.prev,
        mocks: [],
        tasks: Array.from({ length: subj.tasks }, () => ({ types: '', status: 0 }))
    };
}

function egeLoad() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(EGE_KEY)); } catch (e) { data = null; }
    if (!data || typeof data !== 'object') data = {};
    if (typeof data.target !== 'number') data.target = 100;
    if (!data.examDate) data.examDate = '2027-06-01';
    if (!data.subjects) data.subjects = {};
    EGE_SUBJECTS.forEach(subj => {
        let s = data.subjects[subj.id];
        if (!s) s = data.subjects[subj.id] = egeDefaultSubject(subj);
        if (!Array.isArray(s.mocks)) s.mocks = [];
        if (!Array.isArray(s.tasks)) s.tasks = [];
        for (let i = 0; i < subj.tasks; i++) {
            if (!s.tasks[i]) s.tasks[i] = { types: '', status: 0 };
        }
        s.tasks.length = subj.tasks;
    });
    return data;
}

let ege = egeLoad();

function egeSave() {
    localStorage.setItem(EGE_KEY, JSON.stringify(ege));
}

function egeEsc(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function egeNum(v) {
    return (typeof v === 'number' && isFinite(v)) ? v : null;
}

// ---------- Расчёты (аналог формул дашборда) ----------

function egeStats(subjId) {
    const s = ege.subjects[subjId];
    const scores = s.mocks.map(m => egeNum(m.score)).filter(v => v !== null);
    const last = scores.length ? scores[scores.length - 1] : null;
    const best = scores.length ? Math.max(...scores) : null;
    const counts = [0, 0, 0, 0];
    s.tasks.forEach(t => { counts[t.status] = (counts[t.status] || 0) + 1; });
    const total = s.tasks.length;
    const done = counts[2] + counts[3];
    return {
        prev: egeNum(s.prev),
        target: ege.target,
        need: egeNum(s.prev) !== null ? ege.target - s.prev : null,
        last, best,
        toTargetLast: last !== null ? ege.target - last : null,
        total, counts, done,
        donePct: total ? done / total : null
    };
}

function egeDaysLeft() {
    if (!ege.examDate) return null;
    const exam = new Date(ege.examDate + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((exam - today) / 86400000));
}

function egeFmt(v) {
    return v === null || v === undefined ? '—' : String(v);
}

// ---------- Настройки дашборда ----------

function egeSetTarget(val) {
    const n = Number(val);
    if (val === '' || !isFinite(n) || n < 0 || n > 100) {
        alert('Целевой балл — число от 0 до 100.');
    } else {
        ege.target = Math.round(n);
        egeSave();
    }
    renderEgeDashboard();
}

function egeSetExamDate(val) {
    if (val) {
        ege.examDate = val;
        egeSave();
    }
    renderEgeDashboard();
}

function egeSetPrev(subjId, val) {
    const n = Number(val);
    if (val === '') {
        ege.subjects[subjId].prev = null;
    } else if (!isFinite(n) || n < 0 || n > 100) {
        alert('Результат — число от 0 до 100.');
    } else {
        ege.subjects[subjId].prev = Math.round(n);
    }
    egeSave();
    renderEgeDashboard();
}

// ---------- Дашборд ----------

function egeStatusBar(subjId, st) {
    const segs = st.counts.map((c, i) => ({ c, i })).filter(x => x.c > 0);
    const bar = segs.map(x => {
        const pct = (x.c / st.total) * 100;
        const tip = `${EGE_STATUSES[x.i]}: <b>${x.c}</b> из ${st.total} (${Math.round(pct)}%)`;
        return `<div data-tip="${egeEsc(tip)}" class="h-full first:rounded-l-md last:rounded-r-md" style="width:${pct}%;background:${EGE_STATUS_COLORS[x.i]}"></div>`;
    }).join('');
    const legend = EGE_STATUSES.map((name, i) => `
        <div class="flex items-center justify-between gap-2 py-1.5 border-b border-slate-800 text-xs">
            <span class="flex items-center gap-2 text-slate-400">
                <span class="inline-block w-2.5 h-2.5 rounded-sm" style="background:${EGE_STATUS_COLORS[i]}"></span>${name}
            </span>
            <span class="font-semibold text-slate-200">${st.counts[i]}</span>
        </div>`).join('');
    return `
        <div class="space-y-3">
            <div class="flex items-baseline justify-between gap-2">
                <h4 class="text-sm font-semibold text-slate-200">Пройденность номеров по статусам</h4>
                <span class="text-xs text-slate-400">${st.total} номеров</span>
            </div>
            <div class="flex h-4 gap-[2px] w-full" role="img" aria-label="Распределение номеров по статусам">${bar}</div>
            <div>${legend}</div>
        </div>`;
}

function egeMockChart(subjId, subjName) {
    const s = ege.subjects[subjId];
    const pts = [];
    s.mocks.forEach((m, idx) => {
        const v = egeNum(m.score);
        if (v !== null) pts.push({ n: idx + 1, v, date: m.date, source: m.source });
    });
    const header = `<div class="flex items-baseline justify-between gap-2">
            <h4 class="text-sm font-semibold text-slate-200">${subjName}: пробники и цель</h4>
            <span class="text-xs text-slate-400">тестовый балл</span>
        </div>`;
    if (!pts.length) {
        return `<div class="space-y-3">${header}
            <div class="h-40 flex items-center justify-center rounded-2xl border border-dashed border-slate-700 text-xs text-slate-500 text-center px-4">
                Пока нет пробников. Добавьте результат во вкладке «Пробники».
            </div></div>`;
    }
    const W = 560, H = 220, L = 34, R = 14, T = 14, B = 30;
    const iw = W - L - R, ih = H - T - B;
    const maxN = Math.max(pts[pts.length - 1].n, 2);
    const minN = 1;
    const x = n => L + (maxN === minN ? iw / 2 : ((n - minN) / (maxN - minN)) * iw);
    const y = v => T + ih - (Math.max(0, Math.min(100, v)) / 100) * ih;

    let grid = '';
    [0, 25, 50, 75, 100].forEach(v => {
        grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#1e293b" stroke-width="1"/>`;
        grid += `<text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#64748b">${v}</text>`;
    });
    // Подписи номеров пробников — не больше ~8 штук, чтобы не слипались
    const stepN = Math.max(1, Math.ceil((maxN - minN + 1) / 8));
    let xl = '';
    for (let n = minN; n <= maxN; n += stepN) {
        xl += `<text x="${x(n)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#64748b">№${n}</text>`;
    }
    const target = ege.target;
    const tgt = `<line x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4"/>
        <text x="${W - R}" y="${y(target) - 6}" text-anchor="end" font-size="11" fill="#cbd5e1">Цель ${target}</text>`;
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.n)},${y(p.v)}`).join(' ');
    const line = pts.length > 1 ? `<path d="${path}" fill="none" stroke="${EGE_LINE_COLOR}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : '';
    const lastP = pts[pts.length - 1];
    const dots = pts.map(p => {
        const tip = `Пробник №${p.n}${p.date ? ' • ' + egeEsc(p.date) : ''}<br>${p.source ? egeEsc(p.source) + '<br>' : ''}Балл: <b>${p.v}</b> • до цели: ${target - p.v}`;
        return `<g data-tip="${egeEsc(tip)}" style="cursor:default">
            <circle cx="${x(p.n)}" cy="${y(p.v)}" r="14" fill="transparent"/>
            <circle cx="${x(p.n)}" cy="${y(p.v)}" r="4.5" fill="${EGE_LINE_COLOR}" stroke="#0f172a" stroke-width="2"/>
        </g>`;
    }).join('');
    const lastLabel = `<text x="${Math.min(x(lastP.n), W - R - 4)}" y="${y(lastP.v) + (lastP.v > target - 8 ? 18 : -10)}" text-anchor="${x(lastP.n) > W - 60 ? 'end' : 'middle'}" font-size="12" font-weight="600" fill="#f1f5f9">${lastP.v}</text>`;
    return `<div class="space-y-3">${header}
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto" role="img" aria-label="${egeEsc(subjName)}: баллы пробников и цель">
            ${grid}${xl}${tgt}${line}${dots}${lastLabel}
        </svg></div>`;
}

function renderEgeDashboard() {
    const tEl = document.getElementById('ege-target');
    const dEl = document.getElementById('ege-exam-date');
    if (!tEl) return;
    tEl.value = ege.target;
    dEl.value = ege.examDate;
    const dl = egeDaysLeft();
    document.getElementById('ege-days-left').textContent = dl === null ? '—' : dl;

    document.getElementById('ege-dash-subjects').innerHTML = EGE_SUBJECTS.map(subj => {
        const st = egeStats(subj.id);
        const tile = (label, val, accent) => `
            <div class="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3">
                <p class="text-[11px] text-slate-400 leading-tight">${label}</p>
                <p class="text-2xl font-extrabold tracking-tight mt-1 ${accent || 'text-slate-100'}">${egeFmt(val)}</p>
            </div>`;
        const row = (label, val) => `
            <div class="flex justify-between items-center gap-3 py-2 border-b border-slate-800 text-xs">
                <span class="text-slate-400">${label}</span>
                <span class="font-semibold text-slate-200">${val}</span>
            </div>`;
        const pct = st.donePct === null ? '—' : Math.round(st.donePct * 100) + '%';
        return `
        <div class="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-6 min-w-0">
            <div class="flex items-center justify-between gap-3">
                <h3 class="text-lg font-bold text-slate-100">${subj.name}</h3>
                <span class="text-xs text-slate-400">пройдено <b class="text-slate-100">${pct}</b></span>
            </div>
            <div class="grid grid-cols-3 gap-2 sm:gap-3">
                ${tile('Последний пробник', st.last)}
                ${tile('Лучший пробник', st.best)}
                ${tile('До цели по последнему', st.toTargetLast)}
            </div>
            <div>
                <div class="flex justify-between items-center gap-3 py-2 border-b border-slate-800 text-xs">
                    <label for="ege-prev-${subj.id}" class="text-slate-400">Результат прошлого года</label>
                    <input id="ege-prev-${subj.id}" type="number" min="0" max="100" value="${st.prev === null ? '' : st.prev}" onchange="egeSetPrev('${subj.id}', this.value)" class="w-20 bg-slate-800 border border-slate-600 text-slate-100 text-right rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                </div>
                ${row('Цель', st.target)}
                ${row('Нужно прибавить', egeFmt(st.need))}
                ${row('Всего номеров в экзамене', st.total)}
                ${row('Пройдено номеров (изучено + закреплено)', st.done)}
                ${row('Пройдено, % от экзамена', pct)}
            </div>
            ${egeStatusBar(subj.id, st)}
            ${egeMockChart(subj.id, subj.name)}
        </div>`;
    }).join('');
    if (window.lucide) lucide.createIcons();
}

// ---------- Пробники ----------

function egeAddMock(subjId) {
    const today = new Date().toISOString().split('T')[0];
    ege.subjects[subjId].mocks.push({ id: 'm' + Date.now(), date: today, source: '', primary: null, score: null });
    egeSave();
    renderEgeMocks();
}

function egeRemoveMock(subjId, mockId) {
    const s = ege.subjects[subjId];
    const idx = s.mocks.findIndex(m => m.id === mockId);
    if (idx < 0) return;
    if (!confirm(`Удалить пробник №${idx + 1}?`)) return;
    s.mocks.splice(idx, 1);
    egeSave();
    renderEgeMocks();
}

function egeUpdateMock(subjId, mockId, field, el) {
    const subj = EGE_SUBJECTS.find(x => x.id === subjId);
    const m = ege.subjects[subjId].mocks.find(x => x.id === mockId);
    if (!m) return;
    let val = el.value;
    if (field === 'primary' || field === 'score') {
        const max = field === 'primary' ? subj.maxPrimary : 100;
        if (val === '') {
            m[field] = null;
        } else {
            const n = Number(val);
            if (!Number.isInteger(n) || n < 0 || n > max) {
                alert(`Введите целое число от 0 до ${max}.`);
                el.value = m[field] === null ? '' : m[field];
                return;
            }
            m[field] = n;
        }
    } else {
        m[field] = val;
    }
    egeSave();
    if (field === 'score') {
        const cell = document.getElementById(`ege-togo-${mockId}`);
        if (cell) cell.textContent = m.score === null ? '—' : ege.target - m.score;
    }
}

function renderEgeMocks() {
    const container = document.getElementById('ege-mocks-container');
    if (!container) return;
    const inp = 'bg-slate-800 border border-slate-600 text-slate-100 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500';
    container.innerHTML = EGE_SUBJECTS.map(subj => {
        const mocks = ege.subjects[subj.id].mocks;
        const rows = mocks.map((m, idx) => `
            <tr class="border-b border-slate-800/60">
                <td class="p-2 text-slate-500 font-medium">${idx + 1}</td>
                <td class="p-2"><input type="date" value="${egeEsc(m.date)}" onchange="egeUpdateMock('${subj.id}','${m.id}','date',this)" class="${inp} w-36"></td>
                <td class="p-2"><input type="text" value="${egeEsc(m.source)}" placeholder="напр. ФИПИ, вариант 3" onchange="egeUpdateMock('${subj.id}','${m.id}','source',this)" class="${inp} w-full min-w-[10rem]"></td>
                <td class="p-2"><input type="number" min="0" max="${subj.maxPrimary}" step="1" value="${m.primary === null ? '' : m.primary}" placeholder="0–${subj.maxPrimary}" onchange="egeUpdateMock('${subj.id}','${m.id}','primary',this)" class="${inp} w-20 text-right"></td>
                <td class="p-2"><input type="number" min="0" max="100" step="1" value="${m.score === null ? '' : m.score}" placeholder="0–100" onchange="egeUpdateMock('${subj.id}','${m.id}','score',this)" class="${inp} w-20 text-right"></td>
                <td class="p-2 text-right text-slate-400">${ege.target}</td>
                <td id="ege-togo-${m.id}" class="p-2 text-right font-semibold text-slate-200">${m.score === null ? '—' : ege.target - m.score}</td>
                <td class="p-2 text-right">
                    <button onclick="egeRemoveMock('${subj.id}','${m.id}')" class="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 transition" title="Удалить пробник">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                </td>
            </tr>`).join('');
        const body = mocks.length ? `
            <div class="overflow-x-auto">
                <table class="w-full border-collapse text-xs">
                    <thead>
                        <tr class="text-slate-400 border-b border-slate-800 text-left">
                            <th class="p-2 font-semibold">№</th>
                            <th class="p-2 font-semibold">Дата</th>
                            <th class="p-2 font-semibold">Источник / вариант</th>
                            <th class="p-2 font-semibold text-right">Первичный</th>
                            <th class="p-2 font-semibold text-right">Тестовый</th>
                            <th class="p-2 font-semibold text-right">Цель</th>
                            <th class="p-2 font-semibold text-right">До цели</th>
                            <th class="p-2"></th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>` : `<p class="text-xs text-slate-500 py-2">Пробников пока нет. Нажмите «Добавить пробник», когда напишете первый.</p>`;
        return `
        <div class="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 space-y-4">
            <div class="flex flex-wrap justify-between items-center gap-3 border-b border-slate-800 pb-3">
                <div>
                    <h3 class="text-lg font-bold text-slate-100">${subj.name}</h3>
                    <p class="text-[11px] text-slate-500">Первичный балл: 0–${subj.maxPrimary} • тестовый: 0–100</p>
                </div>
                <button onclick="egeAddMock('${subj.id}')" class="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap transition">
                    <i data-lucide="plus" class="w-4 h-4"></i> Добавить пробник
                </button>
            </div>
            ${body}
        </div>`;
    }).join('');
    if (window.lucide) lucide.createIcons();
}

// ---------- Статистика ----------

function egeStatusStyle(i) {
    const c = EGE_STATUS_COLORS[i] || EGE_STATUS_COLORS[0];
    return `border-color:${c};box-shadow:inset 4px 0 0 ${c}`;
}

function egeUpdateTask(subjId, idx, field, el) {
    const t = ege.subjects[subjId].tasks[idx];
    if (!t) return;
    if (field === 'status') {
        t.status = Number(el.value) || 0;
        el.setAttribute('style', egeStatusStyle(t.status));
        egeRenderStatsSummary(subjId);
    } else {
        t.types = el.value;
    }
    egeSave();
}

function egeRenderStatsSummary(subjId) {
    const el = document.getElementById(`ege-stats-sum-${subjId}`);
    if (!el) return;
    const st = egeStats(subjId);
    el.innerHTML = EGE_STATUSES.map((name, i) => `
        <span class="flex items-center gap-1.5"><span class="inline-block w-2.5 h-2.5 rounded-sm" style="background:${EGE_STATUS_COLORS[i]}"></span>${name}: <b class="text-slate-200">${st.counts[i]}</b></span>`).join('');
}

function renderEgeStats() {
    const container = document.getElementById('ege-stats-container');
    if (!container) return;
    container.innerHTML = EGE_SUBJECTS.map(subj => {
        const tasks = ege.subjects[subj.id].tasks;
        const rows = tasks.map((t, idx) => `
            <div class="flex flex-col sm:flex-row sm:items-center gap-2 py-2 border-b border-slate-800/60">
                <span class="shrink-0 w-10 text-xs font-bold text-slate-300">№${idx + 1}</span>
                <input type="text" value="${egeEsc(t.types)}" placeholder="Какие типы заданий изучены" onchange="egeUpdateTask('${subj.id}',${idx},'types',this)" class="flex-1 min-w-0 bg-slate-800 border border-slate-600 text-slate-100 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <select onchange="egeUpdateTask('${subj.id}',${idx},'status',this)" style="${egeStatusStyle(t.status)}" class="sm:w-36 shrink-0 bg-slate-800 border text-slate-100 rounded-lg pl-3 pr-2 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    ${EGE_STATUSES.map((name, i) => `<option value="${i}" ${i === t.status ? 'selected' : ''}>${name}</option>`).join('')}
                </select>
            </div>`).join('');
        return `
        <div class="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 space-y-3 min-w-0">
            <div class="border-b border-slate-800 pb-3 space-y-2">
                <h3 class="text-lg font-bold text-slate-100">${subj.name}</h3>
                <div id="ege-stats-sum-${subj.id}" class="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400"></div>
            </div>
            <div>${rows}</div>
        </div>`;
    }).join('');
    EGE_SUBJECTS.forEach(subj => egeRenderStatsSummary(subj.id));
}

// ---------- Подсказки при наведении / касании ----------

(function () {
    let tip = null;
    function show(e, target) {
        if (!tip) tip = document.getElementById('ege-tip');
        if (!tip) return;
        tip.innerHTML = target.getAttribute('data-tip');
        tip.classList.remove('hidden');
        const pad = 8;
        let left = e.clientX + 12;
        let top = e.clientY - tip.offsetHeight - 12;
        if (left + tip.offsetWidth > window.innerWidth - pad) left = e.clientX - tip.offsetWidth - 12;
        if (top < pad) top = e.clientY + 16;
        tip.style.left = Math.max(pad, left) + 'px';
        tip.style.top = top + 'px';
    }
    function hide() { if (tip) tip.classList.add('hidden'); }
    document.addEventListener('pointermove', e => {
        const t = e.target.closest && e.target.closest('[data-tip]');
        if (t) show(e, t); else hide();
    });
    document.addEventListener('pointerdown', e => {
        const t = e.target.closest && e.target.closest('[data-tip]');
        if (t) show(e, t); else hide();
    });
    window.addEventListener('scroll', hide, { passive: true });
})();
