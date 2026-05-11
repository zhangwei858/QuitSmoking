const Utils = {
    getTodayString() {
        const now = new Date();
        return this.formatDate(now);
    },
    formatDate(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    },
    formatNumber(num) {
        return num.toLocaleString('zh-CN');
    },
    getWeekday(date) {
        const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
        return weekdays[date.getDay()];
    },
    getMonthName(date) {
        return `${date.getFullYear()}年${date.getMonth() + 1}月`;
    },
    showToast(message, duration = 2000) {
        const toast = document.getElementById('toast');
        const msgEl = document.getElementById('toast-message');
        msgEl.textContent = message;
        toast.classList.add('active');
        setTimeout(() => toast.classList.remove('active'), duration);
    },
    showModal(id) {
        document.getElementById(id).classList.add('active');
    },
    hideModal(id) {
        document.getElementById(id).classList.remove('active');
    }
};