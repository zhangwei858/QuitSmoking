const AppState = {
    settings: { quitDate: '', dailyCost: 30, dailyConsumption: 20 },
    currentStreak: 0, totalDays: 0, totalSaved: 0, avoidedCigarettes: 0,
    todayCheckedIn: false, currentMonth: new Date(), checkins: {},
    unlockedBadges: [], newBadge: null, currentPage: 'home', loading: true,
    quitTimestamp: null, settingsLocked: false,
    pages: ['home', 'smoking', 'stories', 'calendar', 'my']
};
