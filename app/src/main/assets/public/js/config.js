const CONFIG = {
    API_BASE_URL: '/api',
    MOCK_MODE: true,
    BADGES: {
        'day_1': { name: '第一天', icon: '🌱', days: 1 },
        'day_7': { name: '一周勇士', icon: '🌿', days: 7 },
        'day_14': { name: '两周达人', icon: '🌳', days: 14 },
        'day_30': { name: '满月战士', icon: '🏆', days: 30 },
        'day_100': { name: '百日英雄', icon: '⭐', days: 100 },
        'day_180': { name: '半年蜕变', icon: '🌟', days: 180 },
        'day_365': { name: '一周年', icon: '🎉', days: 365 }
    },
    HEALTH_TIMELINE: [
        { time: '20分钟', desc: '血压和脉搏恢复正常' },
        { time: '8小时', desc: '血液氧气水平恢复正常' },
        { time: '24小时', desc: '心脏病风险开始下降' },
        { time: '2-12周', desc: '血液循环改善，肺功能提升' },
        { time: '1年', desc: '心脏病风险降至一半' }
    ]
};