document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    setupRouter();
    setupEventListeners();
    setupSwipeNavigation();
    try {
        await loadInitialData();
    } catch (e) {
        console.error('Failed to load initial data:', e);
    }
    updateTimer();
    setInterval(updateTimer, 1000);
    hideLoadingScreen();
}

async function loadInitialData() {
    const [todayRes, statsRes, badgesRes, quoteRes] = await Promise.all([
        API.getTodayCheckin(),
        API.getStats(),
        API.getBadges(),
        API.getQuote()
    ]);

    AppState.todayCheckedIn = todayRes.checked_in;
    AppState.totalDays = statsRes.total_days;
    AppState.currentStreak = statsRes.current_streak;
    AppState.totalSaved = statsRes.total_saved;
    AppState.avoidedCigarettes = statsRes.avoided_cigarettes;
    AppState.settings.quitDate = statsRes.quit_date;
    AppState.quitTimestamp = statsRes.quit_timestamp || statsRes.quit_date + 'T00:00:00.000Z';

    updateHomeUI(quoteRes);
    updateCalendarUI();
    updateMyUI(badgesRes);
}

function setupRouter() {
    window.addEventListener('hashchange', handleRoute);
    handleRoute();
}

function handleRoute() {
    const hash = location.hash || '#/home';
    const page = hash.replace('#/', '') || 'home';
    navigateTo(page);
}

function navigateTo(page, direction) {
    const pageEl = document.getElementById(`page-${page}`);
    if (!pageEl) return;

    const allPages = document.querySelectorAll('.page');
    const currentIndex = AppState.pages.indexOf(AppState.currentPage);
    const newIndex = AppState.pages.indexOf(page);

    allPages.forEach(p => {
        p.classList.remove('active', 'slide-left', 'slide-right');
    });
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    if (direction && currentIndex !== newIndex) {
        const oldPage = document.getElementById(`page-${AppState.currentPage}`);
        if (oldPage) {
            if (direction === 'left') {
                oldPage.classList.add('slide-left');
            } else {
                oldPage.classList.add('slide-right');
            }
        }
    }

    pageEl.classList.add('active');
    const navItem = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (navItem) navItem.classList.add('active');

    AppState.currentPage = page;

    if (page === 'smoking') {
        loadSmokingPage();
    }
    if (page === 'stories') {
        loadStoriesPage();
    }
}

function setupSwipeNavigation() {
    let startX = 0;
    let startY = 0;
    let isSwiping = false;

    const container = document.getElementById('pages-container');

    container.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isSwiping = true;
    }, { passive: true });

    container.addEventListener('touchmove', (e) => {
        if (!isSwiping) return;
    }, { passive: true });

    container.addEventListener('touchend', (e) => {
        if (!isSwiping) return;
        isSwiping = false;

        const endX = e.changedTouches[0].clientX;
        const endY = e.changedTouches[0].clientY;
        const dx = endX - startX;
        const dy = endY - startY;

        if (Math.abs(dx) < 60) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.5) return;

        const currentIndex = AppState.pages.indexOf(AppState.currentPage);

        if (dx < 0 && currentIndex < AppState.pages.length - 1) {
            const nextPage = AppState.pages[currentIndex + 1];
            navigateTo(nextPage, 'left');
        } else if (dx > 0 && currentIndex > 0) {
            const prevPage = AppState.pages[currentIndex - 1];
            navigateTo(prevPage, 'right');
        }
    }, { passive: true });
}

function setupEventListeners() {
    document.getElementById('checkin-btn').addEventListener('click', handleCheckin);
    document.getElementById('quote-refresh').addEventListener('click', refreshQuote);
    document.getElementById('save-settings').addEventListener('click', handleSaveOrResetSettings);
    document.getElementById('prev-month').addEventListener('click', () => changeMonth(-1));
    document.getElementById('next-month').addEventListener('click', () => changeMonth(1));
    document.getElementById('smoking-log-btn').addEventListener('click', handleSmokingLog);
    document.getElementById('close-badge-modal').addEventListener('click', () => Utils.hideModal('badge-modal'));
    document.getElementById('confirm-cancel').addEventListener('click', () => Utils.hideModal('confirm-modal'));
    document.getElementById('confirm-ok').addEventListener('click', confirmAction);
    document.getElementById('export-data').addEventListener('click', exportData);
    document.getElementById('import-data').addEventListener('click', importData);
    document.getElementById('reset-data').addEventListener('click', resetData);

    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            navigateTo(page);
        });
    });
}

async function handleCheckin() {
    if (AppState.todayCheckedIn) {
        Utils.showToast('今日已完成打卡');
        return;
    }

    try {
        const res = await API.doCheckin();
        if (res.success) {
            AppState.todayCheckedIn = true;
            AppState.currentStreak = res.data.streak;
            updateHomeUI();
            updateCalendarUI();
            Utils.showToast('打卡成功！');
            if (res.data.new_badge) {
                showBadgeUnlock(res.data.new_badge);
            }
        } else {
            Utils.showToast(res.message || '打卡失败');
        }
    } catch (e) {
        Utils.showToast('网络错误，请重试');
    }
}

function updateHomeUI(quoteRes) {
    document.getElementById('days-count').textContent = AppState.totalDays;
    document.getElementById('streak-count').textContent = AppState.currentStreak;
    document.getElementById('total-saved').textContent = Utils.formatNumber(AppState.totalSaved);
    document.getElementById('avoided-count').textContent = Utils.formatNumber(AppState.avoidedCigarettes);

    const today = new Date();
    document.getElementById('today-day').textContent = today.getDate();
    document.getElementById('today-weekday').textContent = Utils.getWeekday(today);
    document.getElementById('today-month').textContent = Utils.getMonthName(today);

    const btn = document.getElementById('checkin-btn');
    const status = document.getElementById('checkin-status');
    const hint = document.getElementById('checkin-hint');

    if (AppState.todayCheckedIn) {
        btn.classList.add('checked');
        btn.querySelector('.button-text').textContent = '已打卡';
        status.classList.add('checked');
        status.querySelector('.status-text').textContent = '已打卡';
        hint.textContent = '太棒了！继续保持！';
    } else {
        btn.classList.remove('checked');
        btn.querySelector('.button-text').textContent = '今日打卡';
        status.classList.remove('checked');
        status.querySelector('.status-text').textContent = '未打卡';
        hint.textContent = '点击按钮完成今日打卡';
    }

    updateProgress();

    if (quoteRes && quoteRes.content) {
        document.getElementById('daily-quote').textContent = quoteRes.content;
    }
}

function updateProgress() {
    const milestones = [7, 14, 30, 100, 180, 365];
    let nextMilestone = null;

    for (const m of milestones) {
        if (AppState.totalDays < m) {
            nextMilestone = m;
            break;
        }
    }

    if (nextMilestone) {
        const progress = (AppState.totalDays / nextMilestone) * 100;
        document.getElementById('progress-fill').style.width = `${Math.min(progress, 100)}%`;
        document.getElementById('next-milestone-days').textContent = nextMilestone - AppState.totalDays;
    } else {
        document.getElementById('progress-fill').style.width = '100%';
        document.getElementById('next-milestone-days').textContent = '0';
    }
}

async function updateCalendarUI() {
    const d = AppState.currentMonth;
    document.getElementById('current-month').textContent = Utils.getMonthName(d);

    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const monthStr = `${year}-${String(month).padStart(2, '0')}`;
    const firstDay = new Date(year, month - 1, 1).getDay() || 7;
    const daysInMonth = new Date(year, month, 0).getDate();
    const todayStr = Utils.getTodayString();

    let calendarData;
    try {
        calendarData = await API.getCalendar(monthStr);
    } catch (e) {
        calendarData = { days: [], monthly_stats: { total: daysInMonth, checked: 0, rate: 0 } };
    }

    const checkinMap = {};
    const smokingMap = {};
    calendarData.days.forEach(d => {
        checkinMap[d.date] = d.checked;
        smokingMap[d.date] = d.smoking;
    });

    let html = '';
    for (let i = 1; i < firstDay; i++) {
        html += '<div class="calendar-day empty"></div>';
    }

    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const isToday = dateStr === todayStr;
        const isChecked = checkinMap[dateStr];
        const isSmoking = smokingMap[dateStr];
        const isFuture = new Date(dateStr) > new Date();

        let classes = 'calendar-day';
        if (isToday) classes += ' today';
        if (isSmoking) classes += ' smoking';
        else if (isChecked) classes += ' checked';
        if (isFuture) classes += ' future';

        html += `<div class="${classes}" data-date="${dateStr}">${i}</div>`;
    }

    document.getElementById('calendar-grid').innerHTML = html;

    document.getElementById('month-streak').textContent = AppState.currentStreak;
    document.getElementById('month-rate').textContent = calendarData.monthly_stats.rate + '%';
    document.getElementById('month-total').textContent = calendarData.monthly_stats.checked;
}

function changeMonth(delta) {
    AppState.currentMonth.setMonth(AppState.currentMonth.getMonth() + delta);
    updateCalendarUI();
}

async function updateMyUI(badgesRes) {
    try {
        const settingsRes = await API.getSettings();
        AppState.settings = {
            quitDate: settingsRes.quit_date,
            dailyCost: settingsRes.daily_cost,
            dailyConsumption: settingsRes.daily_consumption
        };
        AppState.settingsLocked = settingsRes.settings_locked || false;
    } catch (e) {
        console.error('Failed to load settings:', e);
    }

    document.getElementById('setting-quit-date').value = AppState.settings.quitDate;
    document.getElementById('setting-daily-cost').value = AppState.settings.dailyCost;
    document.getElementById('setting-daily-consumption').value = AppState.settings.dailyConsumption;

    applySettingsLockState();

    if (badgesRes) {
        document.getElementById('badges-count').textContent = `${badgesRes.unlocked}/${badgesRes.total}`;

        const badgesHtml = badgesRes.badges.map(badge => `
            <div class="badge-item ${badge.unlocked ? '' : 'locked'}">
                <span class="badge-icon">${badge.icon}</span>
                <span class="badge-name">${badge.name}</span>
            </div>
        `).join('');
        document.getElementById('badges-grid').innerHTML = badgesHtml;
    }
}

function applySettingsLockState() {
    const inputs = document.querySelectorAll('#setting-quit-date, #setting-daily-cost, #setting-daily-consumption');
    const saveBtn = document.getElementById('save-settings');
    const btnText = document.getElementById('save-settings-text');

    if (AppState.settingsLocked) {
        inputs.forEach(i => { i.disabled = true; i.classList.add('input-locked'); });
        btnText.textContent = '重新设置';
        saveBtn.classList.add('reset-mode');
    } else {
        inputs.forEach(i => { i.disabled = false; i.classList.remove('input-locked'); });
        btnText.textContent = '保存设置';
        saveBtn.classList.remove('reset-mode');
    }
}

async function handleSaveOrResetSettings() {
    if (AppState.settingsLocked) {
        AppState.settingsLocked = false;
        applySettingsLockState();
        Utils.showToast('设置已解锁，修改后请保存');
        return;
    }

    const quitDate = document.getElementById('setting-quit-date').value;
    const dailyCost = parseInt(document.getElementById('setting-daily-cost').value);
    const dailyConsumption = parseInt(document.getElementById('setting-daily-consumption').value);

    if (!quitDate) {
        Utils.showToast('请设置戒烟日期');
        return;
    }

    try {
        await API.updateSettings({
            quit_date: quitDate,
            daily_cost: dailyCost,
            daily_consumption: dailyConsumption
        });
        AppState.settingsLocked = true;
        applySettingsLockState();
        Utils.showToast('设置已保存并锁定');
        await loadInitialData();
    } catch (e) {
        Utils.showToast('保存失败，请重试');
    }
}

async function refreshQuote() {
    try {
        const res = await API.getQuote();
        document.getElementById('daily-quote').textContent = res.content;
    } catch (e) {
        console.error('Failed to refresh quote:', e);
    }
}

function showBadgeUnlock(badge) {
    document.getElementById('unlocked-badge-icon').textContent = badge.icon;
    document.getElementById('unlocked-badge-name').textContent = badge.name;
    document.getElementById('unlocked-badge-desc').textContent = `连续戒烟${badge.days}天！`;
    Utils.showModal('badge-modal');
}

async function exportData() {
    try {
        const data = await API.exportData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quit-smoking-backup-${Utils.getTodayString()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        Utils.showToast('数据已导出');
    } catch (e) {
        Utils.showToast('导出失败');
    }
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = async (evt) => {
                try {
                    const data = JSON.parse(evt.target.result);
                    await API.importData(data);
                    Utils.showToast('数据已导入');
                    await loadInitialData();
                } catch (err) {
                    Utils.showToast('导入失败：文件格式错误');
                }
            };
            reader.readAsText(file);
        }
    };
    input.click();
}

function resetData() {
    document.getElementById('confirm-title').textContent = '确认重置';
    document.getElementById('confirm-message').textContent = '确定要重置所有数据吗？此操作不可恢复。';
    Utils.showModal('confirm-modal');
    confirmCallback = async () => {
        try {
            await API.resetData();
            Utils.showToast('数据已重置');
            await loadInitialData();
        } catch (e) {
            Utils.showToast('重置失败');
        }
    };
}

let confirmCallback = null;
function confirmAction() {
    Utils.hideModal('confirm-modal');
    if (confirmCallback) confirmCallback();
}

function updateTimer() {
    if (!AppState.quitTimestamp) return;
    const quitTime = new Date(AppState.quitTimestamp);
    const now = new Date();
    const diff = now - quitTime;

    if (diff < 0) {
        document.getElementById('days-count').textContent = '0';
        document.getElementById('hours-count').textContent = '0';
        document.getElementById('minutes-count').textContent = '0';
        return;
    }

    const totalMinutes = Math.floor(diff / (1000 * 60));
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    document.getElementById('days-count').textContent = days;
    document.getElementById('hours-count').textContent = hours;
    document.getElementById('minutes-count').textContent = minutes;
}

function hideLoadingScreen() {
    setTimeout(() => {
        document.getElementById('loading-screen').classList.add('hidden');
        AppState.loading = false;
    }, 800);
}

async function handleSmokingLog() {
    const noteInput = document.getElementById('smoking-note-input');
    const note = noteInput ? noteInput.value.trim() : null;

    if (!note) {
        Utils.showToast('请填写吸烟原因，如：压力大、饭后、社交等');
        if (noteInput) noteInput.focus();
        return;
    }

    try {
        const res = await API.request('/smoking/log', {
            method: 'POST',
            body: { note }
        });
        if (res.success) {
            Utils.showToast('已记录，计时已重置，不要气馁！');
            if (noteInput) noteInput.value = '';
            await loadInitialData();
            loadSmokingPage();
        } else {
            Utils.showToast(res.message || '记录失败');
        }
    } catch (e) {
        Utils.showToast('记录失败，请重试');
    }
}

async function loadSmokingPage() {
    try {
        const [statsRes, logsRes] = await Promise.all([
            API.request('/smoking/stats?days=30'),
            API.request('/smoking/logs?days=7')
        ]);
        if (statsRes && logsRes && !statsRes.offline && !logsRes.offline) {
            updateSmokingUI(statsRes, logsRes);
        }
    } catch (e) {
        console.error('Failed to load smoking data:', e);
    }
}

function updateSmokingUI(stats, logsData) {
    document.getElementById('smoking-today-count').textContent = stats.today_count || 0;
    document.getElementById('smoking-stat-total').textContent = stats.total || 0;
    document.getElementById('smoking-stat-days').textContent = stats.smoking_days || 0;
    document.getElementById('smoking-stat-clean').textContent = stats.clean_days || 30;

    renderSmokingChart(stats.daily || []);
    renderHourChart(stats.by_hour || []);
    renderSmokingLogs(logsData.logs || []);
}

function renderSmokingChart(daily) {
    const container = document.getElementById('chart-bars');
    if (!container) return;

    const last7 = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dateStr = Utils.formatDate(d);
        const found = daily.find(item => item.date === dateStr);
        last7.push({
            date: dateStr,
            count: found ? found.count : 0,
            label: ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
        });
    }

    const maxCount = Math.max(...last7.map(d => d.count), 1);

    container.innerHTML = last7.map(item => {
        const height = item.count > 0 ? Math.max((item.count / maxCount) * 80, 8) : 4;
        const barClass = item.count === 0 ? 'chart-bar zero' : 'chart-bar';
        return `
            <div class="chart-bar-item">
                <span class="chart-bar-value">${item.count || ''}</span>
                <div class="${barClass}" style="height: ${height}px;"></div>
                <span class="chart-bar-label">${item.label}</span>
            </div>
        `;
    }).join('');
}

function renderHourChart(byHour) {
    const container = document.getElementById('hour-chart');
    if (!container) return;

    const existingLabels = container.parentNode.querySelector('.hour-labels');
    if (existingLabels) existingLabels.remove();

    const hourMap = {};
    byHour.forEach(h => { hourMap[h.hour] = h.count; });

    const maxCount = Math.max(...byHour.map(h => h.count), 1);
    const peakThreshold = maxCount * 0.7;

    let barsHtml = '';
    for (let h = 0; h < 24; h++) {
        const count = hourMap[h] || 0;
        const height = count > 0 ? Math.max((count / maxCount) * 60, 4) : 2;
        let barClass = 'hour-bar';
        if (count === 0) barClass += ' zero';
        else if (count >= peakThreshold) barClass += ' peak';
        barsHtml += `<div class="${barClass}" style="height: ${height}px;" title="${h}时: ${count}支"></div>`;
    }
    container.innerHTML = barsHtml;

    const labelsHtml = [0, 6, 12, 18, 23].map(h => `<span>${h}</span>`).join('');
    const labelsDiv = document.createElement('div');
    labelsDiv.className = 'hour-labels';
    labelsDiv.innerHTML = labelsHtml;
    container.parentNode.appendChild(labelsDiv);
}

function renderSmokingLogs(logs) {
    const listEl = document.getElementById('smoking-logs-list');
    const emptyEl = document.getElementById('smoking-logs-empty');
    if (!listEl) return;

    if (!logs || logs.length === 0) {
        listEl.style.display = 'none';
        if (emptyEl) emptyEl.style.display = 'block';
        return;
    }

    listEl.style.display = 'flex';
    if (emptyEl) emptyEl.style.display = 'none';

    listEl.innerHTML = logs.map(log => {
        const dt = new Date(log.logged_at);
        const timeStr = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
        const dateStr = `${dt.getMonth() + 1}/${dt.getDate()}`;
        const noteText = log.note || '无备注';
        const noteClass = log.note ? 'log-note' : 'log-note empty';

        return `
            <div class="log-item" data-id="${log.id}">
                <div class="log-time">
                    <span class="log-time-main">${timeStr}</span>
                    <span class="log-time-date">${dateStr}</span>
                </div>
                <div class="log-info">
                    <span class="${noteClass}">${noteText}</span>
                </div>
                <button class="log-delete" onclick="deleteSmokingLog(${log.id})">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                </button>
            </div>
        `;
    }).join('');
}

async function deleteSmokingLog(logId) {
    try {
        await API.request(`/smoking/log/${logId}`, { method: 'DELETE' });
        Utils.showToast('记录已删除');
        loadSmokingPage();
    } catch (e) {
        Utils.showToast('删除失败');
    }
}

const SMOKING_STORIES = [
    {
        icon: '🫁',
        tag: '肺部损伤',
        title: '老张的肺',
        content: '老张抽烟25年，每天一包半。体检时医生指着CT片说："你的肺已经变黑了。"他看着片子上那些灰白色的斑点，像夜空中的乌云。医生说再不戒，5年内肺气肿是轻的。他想起女儿说"爸爸你喘气声音好大"，那一刻他决定戒烟。',
        fact: '吸烟者患慢阻肺的风险是非吸烟者的5倍，每天吸20支以上者风险高达7倍。',
        color: '#E53935'
    },
    {
        icon: '💔',
        tag: '心脏危机',
        title: '凌晨三点的急救车',
        content: '王哥42岁，烟龄20年。凌晨三点，胸口像被巨石压住，冷汗湿透睡衣。妻子拨打120，救护车呼啸而来。冠脉造影显示三根血管堵了两根半。手术台上他后悔了——那些"饭后一支烟"的快乐，差点让他再也看不到儿子上大学。',
        fact: '吸烟使冠心病风险增加2-4倍，每天吸烟超过20支者心梗风险增加6倍。',
        color: '#D32F2F'
    },
    {
        icon: '👨‍👩‍👧',
        tag: '二手烟',
        title: '女儿的咳嗽',
        content: '李明总是在阳台抽烟，觉得关上门就没事。直到6岁的女儿反复咳嗽，医生问"家里有人抽烟吗？"他才知道，二手烟没有安全剂量。女儿被动吸入的每一口烟，都在伤害她幼嫩的呼吸道。他看着女儿吃药的样子，把烟盒扔进了垃圾桶。',
        fact: '二手烟含有7000多种化学物质，其中70种已知致癌。儿童暴露于二手烟，哮喘风险增加50%。',
        color: '#F57C00'
    },
    {
        icon: '🪦',
        tag: '生命代价',
        title: '缺席的父亲',
        content: '老刘48岁确诊肺癌晚期，从确诊到离世只有8个月。他最痛苦的不是病痛，是儿子婚礼上那个空着的座位。他曾经觉得"抽烟是自己的事"，却没想到最终缺席了家人最重要的时刻。妻子说："他最后悔的就是没早点戒烟。"',
        fact: '中国每年超过100万人死于烟草相关疾病，平均每30秒就有1人因烟草死亡。',
        color: '#6A1B9A'
    },
    {
        icon: '🦷',
        tag: '口腔癌变',
        title: '嚼不动的苹果',
        content: '陈叔喜欢边抽烟边喝茶，嘴里总叼着烟。50岁那年，舌头侧面长了个白斑，活检结果是鳞状细胞癌。手术切了半边舌头，从此说话含糊，吃东西只能用一边嚼。他最想念的不是烟，是能正常咬一口苹果的日子。',
        fact: '吸烟者口腔癌风险是非吸烟者的5-10倍，75%的口腔癌与烟草有关。',
        color: '#E64A19'
    },
    {
        icon: '💰',
        tag: '经济账',
        title: '烧掉的房子',
        content: '赵哥算了一笔账：20年烟龄，每天一包25元，一年9125元，20年就是18万多。他苦笑着说："够付一套小房子的首付了。"而住院做支架手术又花了8万。他终于明白，抽烟不是在花钱，是在烧钱——烧掉的是健康，也是未来。',
        fact: '按每包25元计算，每天一包年消费9125元，20年累计18.25万元，这还不包括因吸烟增加的医疗支出。',
        color: '#1565C0'
    },
    {
        icon: '🧠',
        tag: '中风风险',
        title: '偏瘫的右手',
        content: '孙哥45岁，烟龄22年，自诩"身体好得很"。一天早上醒来，右手右脚不听使唤，话也说不清楚。脑梗。康复训练半年，右手勉强能拿筷子，但再也写不出以前那样漂亮的字了。他常看着自己歪歪扭扭的签名发呆，想起那些"再抽最后一根"的承诺。',
        fact: '吸烟使缺血性脑卒中风险增加2-3倍，蛛网膜下腔出血风险增加2-4倍。',
        color: '#00838F'
    },
    {
        icon: '👵',
        tag: '皮肤衰老',
        title: '比同龄人老了十岁',
        content: '刘姐和闺蜜同龄，但每次合照她都显得老很多。皮肤暗沉、眼角纹深、嘴角下垂。医生说这叫"烟民脸"——尼古丁收缩血管，皮肤长期缺氧，胶原蛋白加速流失。戒烟一年后，同事们都说她像变了一个人，气色红润了，皱纹也淡了。',
        fact: '吸烟使皮肤衰老速度加快1.4倍，烟民比同龄非烟民看起来平均老1-2岁，重度烟民差距更大。',
        color: '#AD1457'
    },
    {
        icon: '🏥',
        tag: '膀胱癌',
        title: '尿里的血丝',
        content: '老何58岁，某天发现尿液发红。检查结果：膀胱癌。他从不觉得自己会得癌——"我又不喝酒"。但医生说，烟草中的致癌物通过血液进入肾脏，浓缩在尿液中，长期浸泡膀胱壁。膀胱癌患者中，吸烟者占50%-65%。手术后他逢人就说：别以为抽烟只伤肺。',
        fact: '吸烟是膀胱癌最重要的危险因素，吸烟者患膀胱癌风险是非吸烟者的2-4倍。',
        color: '#4527A0'
    }
];

function loadStoriesPage() {
    const container = document.getElementById('stories-container');
    if (!container || container.children.length > 0) return;

    container.innerHTML = SMOKING_STORIES.map((story, index) => `
        <div class="story-card" style="--story-color: ${story.color};" data-index="${index}">
            <div class="story-header">
                <span class="story-icon">${story.icon}</span>
                <span class="story-tag" style="background: ${story.color};">${story.tag}</span>
            </div>
            <h3 class="story-title">${story.title}</h3>
            <p class="story-content">${story.content}</p>
            <div class="story-fact" style="border-left-color: ${story.color};">
                <span class="fact-label">📊 真相数据</span>
                <p class="fact-text">${story.fact}</p>
            </div>
        </div>
    `).join('');
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((reg) => {
                console.log('Service Worker registered:', reg.scope);
            })
            .catch((err) => {
                console.error('Service Worker registration failed:', err);
            });
    });
}

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
});

window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    Utils.showToast('应用已安装到桌面！');
});
