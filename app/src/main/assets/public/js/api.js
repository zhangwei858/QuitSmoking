const OfflineDB = {
    _key: 'quit_smoking_offline',

    save(data) {
        try { localStorage.setItem(this._key, JSON.stringify(data)); }
        catch (e) { console.error('OfflineDB save error:', e); }
    },

    load() {
        try {
            const raw = localStorage.getItem(this._key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    },

    _now() { return new Date().toISOString(); },
    _today() { return new Date().toISOString().split('T')[0]; },

    getData() {
        let data = this.load();
        if (!data) {
            const now = this._now();
            data = {
                settings: { quitDate: this._today(), dailyCost: 30, dailyConsumption: 20 },
                quitTimestamp: now,
                checkins: {},
                smokingLogs: [],
                unlockedBadges: [],
                settingsLocked: false
            };
            this.save(data);
        }
        if (!data.quitTimestamp) {
            data.quitTimestamp = data.settings.quitDate + 'T00:00:00.000Z';
            this.save(data);
        }
        if (!data.smokingLogs) {
            data.smokingLogs = [];
            this.save(data);
        }
        if (data.settingsLocked === undefined) {
            data.settingsLocked = false;
            this.save(data);
        }
        return data;
    },

    addCheckin(date) {
        const data = this.getData();
        data.checkins[date] = true;
        this.save(data);
    },

    updateSettings(settings) {
        const data = this.getData();
        Object.assign(data.settings, settings);
        if (settings.quitDate) {
            data.quitTimestamp = settings.quitDate + 'T00:00:00.000Z';
        }
        this.save(data);
    },

    lockSettings() {
        const data = this.getData();
        data.settingsLocked = true;
        this.save(data);
    },

    unlockSettings() {
        const data = this.getData();
        data.settingsLocked = false;
        this.save(data);
    },

    addSmokingLog(note) {
        const data = this.getData();
        const now = new Date();
        const log = {
            id: Date.now(),
            logged_at: now.toISOString(),
            date: this._today(),
            note: note || null
        };
        data.smokingLogs.push(log);
        data.quitTimestamp = now.toISOString();
        data.settings.quitDate = this._today();
        this.save(data);
        return log;
    },

    deleteSmokingLog(logId) {
        const data = this.getData();
        data.smokingLogs = data.smokingLogs.filter(l => l.id !== logId);
        this.save(data);
    },

    addBadge(badgeKey) {
        const data = this.getData();
        if (!data.unlockedBadges.includes(badgeKey)) {
            data.unlockedBadges.push(badgeKey);
            this.save(data);
        }
    },

    reset() {
        const now = this._now();
        this.save({
            settings: { quitDate: this._today(), dailyCost: 30, dailyConsumption: 20 },
            quitTimestamp: now,
            checkins: {},
            smokingLogs: [],
            unlockedBadges: [],
            settingsLocked: false
        });
    }
};

const API = {
    _isOnline: true,

    async request(endpoint, options = {}) {
        const url = `${CONFIG.API_BASE_URL}${endpoint}`;
        const fetchOptions = {
            headers: { 'Content-Type': 'application/json' },
            ...options
        };
        if (options.body && typeof options.body === 'object') {
            fetchOptions.body = JSON.stringify(options.body);
        }
        try {
            const response = await fetch(url, fetchOptions);
            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.message || `HTTP ${response.status}`);
            }
            this._isOnline = true;
            return await response.json();
        } catch (error) {
            this._isOnline = false;
            return this.fallback(endpoint, options);
        }
    },

    fallback(endpoint, options) {
        const method = options.method || 'GET';
        const body = options.body || {};
        const data = OfflineDB.getData();
        const ep = endpoint.split('?')[0];

        if (ep === '/checkin' && method === 'POST') {
            const today = Utils.getTodayString();
            OfflineDB.addCheckin(today);
            const totalDays = this._calcDays();
            const newBadge = this._checkBadges(totalDays, data.unlockedBadges);
            return { success: true, message: '打卡成功（离线模式）', data: { date: today, streak: 1, new_badge: newBadge } };
        }
        if (ep === '/checkin/today') {
            const today = Utils.getTodayString();
            return { checked_in: !!data.checkins[today], date: today, note: null };
        }
        if (ep === '/stats') {
            const totalDays = this._calcDays();
            const streak = this._calcStreak(data.checkins);
            return {
                quit_date: data.settings.quitDate,
                quit_timestamp: data.quitTimestamp,
                total_days: totalDays,
                current_streak: streak,
                total_saved: totalDays * data.settings.dailyCost,
                avoided_cigarettes: totalDays * data.settings.dailyConsumption,
                next_milestone: this._nextMilestone(totalDays),
                health_progress: this._healthProgress(totalDays)
            };
        }
        if (ep.startsWith('/calendar')) {
            return this._calendarResponse(endpoint, data.checkins);
        }
        if (ep === '/settings') {
            if (method === 'PUT') {
                OfflineDB.updateSettings({ quitDate: body.quit_date, dailyCost: body.daily_cost, dailyConsumption: body.daily_consumption });
                OfflineDB.lockSettings();
                return { success: true, message: '设置已保存并锁定' };
            }
            return { quit_date: data.settings.quitDate, daily_cost: data.settings.dailyCost, daily_consumption: data.settings.dailyConsumption, settings_locked: data.settingsLocked };
        }
        if (ep === '/settings/unlock') {
            OfflineDB.unlockSettings();
            return { success: true, message: '设置已解锁' };
        }
        if (ep === '/badges') {
            const badges = Object.entries(CONFIG.BADGES).map(([key, b]) => ({
                key, name: b.name, icon: b.icon,
                unlocked: data.unlockedBadges.includes(key),
                unlocked_at: null
            }));
            return { badges, total: badges.length, unlocked: data.unlockedBadges.length };
        }
        if (ep === '/quote') {
            const quotes = [
                '戒烟不是放弃，而是选择更好的生活。',
                '今天是你余生的第一天。',
                '每一支不抽的烟，都是对自己的爱。',
                '坚持就是胜利，你在创造奇迹。',
                '今天不吸烟，明天更轻松。',
                '每一次拒绝，都是对自己的奖励。',
                '你比烟瘾更强大！',
                '深呼吸，这一刻你选择了健康。'
            ];
            return { content: quotes[Math.floor(Math.random() * quotes.length)], author: null };
        }
        if (ep === '/smoking/log' && method === 'POST') {
            const log = OfflineDB.addSmokingLog(body.note);
            return { success: true, message: '已记录', data: log };
        }
        if (ep.startsWith('/smoking/log/') && method === 'DELETE') {
            const logId = parseInt(ep.split('/').pop());
            OfflineDB.deleteSmokingLog(logId);
            return { success: true, message: '已删除' };
        }
        if (ep === '/smoking/stats') {
            return this._smokingStatsResponse(data);
        }
        if (ep === '/smoking/logs') {
            return this._smokingLogsResponse(data);
        }
        if (ep === '/data/export') {
            return { settings: data.settings, quitTimestamp: data.quitTimestamp, checkins: data.checkins, smokingLogs: data.smokingLogs, unlockedBadges: data.unlockedBadges };
        }
        if (ep === '/data/import') {
            return { success: true, message: '离线模式暂不支持导入' };
        }
        if (ep === '/data/reset') {
            OfflineDB.reset();
            return { success: true, message: '数据已重置' };
        }
        return { offline: true };
    },

    _calcDays() {
        const data = OfflineDB.getData();
        const qd = new Date(data.quitTimestamp);
        const now = new Date();
        return Math.max(0, Math.floor((now - qd) / (1000 * 60 * 60 * 24)));
    },

    _calcStreak(checkins) {
        let streak = 0;
        let cur = new Date();
        cur.setHours(0, 0, 0, 0);
        while (true) {
            const ds = Utils.formatDate(cur);
            if (checkins[ds]) { streak++; cur.setDate(cur.getDate() - 1); }
            else break;
        }
        return streak;
    },

    _checkBadges(totalDays, unlocked) {
        let newBadge = null;
        for (const [key, badge] of Object.entries(CONFIG.BADGES)) {
            if (!unlocked.includes(key) && badge.days && totalDays >= badge.days) {
                OfflineDB.addBadge(key);
                newBadge = { key, ...badge };
            }
        }
        return newBadge;
    },

    _nextMilestone(totalDays) {
        for (const m of [7, 14, 30, 100, 180, 365]) {
            if (totalDays < m) return { days: m - totalDays, badge: `${m}天` };
        }
        return null;
    },

    _healthProgress(totalDays) {
        const hours = totalDays * 24;
        const stages = [0.33, 8, 24, 336, 8760];
        const descs = ['血压和脉搏恢复正常', '血液氧气水平恢复正常', '心脏病风险开始下降', '血液循环改善，肺功能提升', '心脏病风险降至一半'];
        let stage = 0;
        for (let i = stages.length - 1; i >= 0; i--) {
            if (hours >= stages[i]) { stage = i; break; }
        }
        return { stage, description: descs[stage] };
    },

    _calendarResponse(endpoint, checkins) {
        const params = new URLSearchParams(endpoint.split('?')[1] || '');
        const month = params.get('month') || Utils.getTodayString().substring(0, 7);
        const [y, m] = month.split('-').map(Number);
        const dim = new Date(y, m, 0).getDate();
        const data = OfflineDB.getData();
        const smokingDateSet = new Set((data.smokingLogs || []).map(l => l.date));
        const days = [];
        for (let i = 1; i <= dim; i++) {
            const ds = `${y}-${String(m).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            days.push({ date: ds, checked: !!checkins[ds], smoking: smokingDateSet.has(ds) });
        }
        const checked = days.filter(d => d.checked).length;
        return { month, days, monthly_stats: { total: dim, checked, rate: Math.round(checked / dim * 100) } };
    },

    _smokingStatsResponse(data) {
        const now = new Date();
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const recentLogs = data.smokingLogs.filter(l => new Date(l.logged_at) >= thirtyDaysAgo);
        const todayStr = Utils.getTodayString();
        const todayLogs = data.smokingLogs.filter(l => l.date === todayStr);

        const dailyMap = {};
        const hourMap = {};
        let smokingDaysSet = new Set();

        recentLogs.forEach(l => {
            const dt = new Date(l.logged_at);
            dailyMap[l.date] = (dailyMap[l.date] || 0) + 1;
            hourMap[dt.getHours()] = (hourMap[dt.getHours()] || 0) + 1;
            smokingDaysSet.add(l.date);
        });

        const daily = Object.entries(dailyMap).map(([date, count]) => ({ date, count }));
        const by_hour = Object.entries(hourMap).map(([hour, count]) => ({ hour: parseInt(hour), count }));

        const totalDays30 = 30;
        const smokingDays = smokingDaysSet.size;
        const cleanDays = totalDays30 - smokingDays;

        return {
            today_count: todayLogs.length,
            total: recentLogs.length,
            smoking_days: smokingDays,
            clean_days: cleanDays,
            daily,
            by_hour
        };
    },

    _smokingLogsResponse(data) {
        const now = new Date();
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const logs = data.smokingLogs
            .filter(l => new Date(l.logged_at) >= sevenDaysAgo)
            .sort((a, b) => new Date(b.logged_at) - new Date(a.logged_at));
        return { logs };
    },

    getTodayCheckin() { return this.request('/checkin/today'); },
    doCheckin(note) { return this.request('/checkin', { method: 'POST', body: { note: note || null } }); },
    getStats() { return this.request('/stats'); },
    getCalendar(month) { return this.request(`/calendar?month=${month}`); },
    getSettings() { return this.request('/settings'); },
    updateSettings(data) { return this.request('/settings', { method: 'PUT', body: data }); },
    unlockSettings() { return this.request('/settings/unlock', { method: 'POST' }); },
    getBadges() { return this.request('/badges'); },
    getQuote() { return this.request('/quote'); },
    exportData() { return this.request('/data/export'); },
    importData(data) { return this.request('/data/import', { method: 'POST', body: data }); },
    resetData() { return this.request('/data/reset', { method: 'POST' }); }
};
