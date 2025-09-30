const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs-extra');

// Import bot data và utilities
const { getBotStats } = require('../utils/botStats');
const { getLogs } = require('../utils/logBuffer');
const moment = require('moment-timezone');
const crypto = require('crypto');

// (Sử dụng global.startBot và global.stopBot được định nghĩa trong mirai.js)

// Trang chính dashboard
router.get('/dashboard', async (req, res) => {
    try {
        const stats = await getBotStats();
        res.render('dashboard', {
            title: 'Dashboard Quản Lý Bot',
            stats: stats,
            error: null,
            currentTime: new Date().toLocaleString('vi-VN')
        });
    } catch (error) {
        console.error('Lỗi khi tải dashboard:', error);
        res.render('dashboard', {
            title: 'Dashboard Quản Lý Bot',
            stats: null,
            error: 'Không thể tải dữ liệu bot',
            currentTime: new Date().toLocaleString('vi-VN')
        });
    }
});

// Trang quản lý bot
router.get('/bot-management', (req, res) => {
    res.render('bot-management', {
        title: 'Quản Lý Bot',
        currentTime: new Date().toLocaleString('vi-VN')
    });
});

// API endpoint để lấy dữ liệu realtime
router.get('/api/stats', async (req, res) => {
    try {
        const stats = await getBotStats();
        res.json({
            success: true,
            data: stats,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// API: logs
router.get('/api/logs', (req, res) => {
    res.json({ success: true, data: getLogs() });
});

// API endpoint để lấy danh sách lệnh
router.get('/api/commands', async (req, res) => {
    try {
        const commands = await getBotStats().then(stats => stats.commands);
        res.json({
            success: true,
            data: commands
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;

// BANS MANAGEMENT
router.get('/bans', async (req, res) => {
    try {
        const bannedUsers = [];
        const bannedThreads = [];

        if (global.data?.userBanned) {
            for (const [uid, info] of global.data.userBanned) {
                const name = global.data?.userName?.get(uid) || uid;
                bannedUsers.push({ id: uid, name, reason: info?.reason || 'Không có', dateAdded: info?.dateAdded || '' });
            }
        }
        if (global.data?.threadBanned) {
            for (const [tid, info] of global.data.threadBanned) {
                const name = global.data?.threadInfo?.get(tid)?.threadName || tid;
                bannedThreads.push({ id: tid, name, reason: info?.reason || 'Không có', dateAdded: info?.dateAdded || '' });
            }
        }

        res.render('bans', {
            title: 'Quản lý Ban',
            users: bannedUsers,
            threads: bannedThreads,
            currentTime: moment().tz('Asia/Ho_Chi_Minh').format('DD/MM/YYYY HH:mm:ss')
        });
    } catch (error) {
        res.status(500).render('error', { title: 'Lỗi Server', error: error.message });
    }
});

router.get('/api/bans', (req, res) => {
    try {
        const users = [];
        const threads = [];
        if (global.data?.userBanned) {
            for (const [uid, info] of global.data.userBanned) {
                const name = global.data?.userName?.get(uid) || uid;
                users.push({ id: uid, name, reason: info?.reason || '', dateAdded: info?.dateAdded || '' });
            }
        }
        if (global.data?.threadBanned) {
            for (const [tid, info] of global.data.threadBanned) {
                const name = global.data?.threadInfo?.get(tid)?.threadName || tid;
                threads.push({ id: tid, name, reason: info?.reason || '', dateAdded: info?.dateAdded || '' });
            }
        }
        res.json({ success: true, data: { users, threads } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/api/unban', async (req, res) => {
    try {
        const { type, id } = req.body || {};
        if (!type || !id) return res.status(400).json({ success: false, error: 'Thiếu tham số' });

        if (type === 'user') {
            const Users = global.db?.Users || global.client?.models?.Users || null;
            if (Users) {
                const userData = await Users.findOne({ where: { userID: id } }).catch(() => null);
            }
            const userModule = require('../../includes/controllers/users.js');
            const dataUser = await userModule.getData(id);
            const data = dataUser.data || {};
            data.banned = 0;
            data.reason = null;
            data.dateAdded = null;
            await userModule.setData(id, { data });
            global.data.userBanned.delete(id);
            return res.json({ success: true });
        }

        if (type === 'thread') {
            const threadModule = require('../../includes/controllers/threads.js');
            const dataThread = await threadModule.getData(id);
            const data = dataThread.data || {};
            data.banned = 0;
            data.reason = null;
            data.dateAdded = null;
            await threadModule.setData(id, { data });
            global.data.threadBanned.delete(id);
            return res.json({ success: true });
        }

        return res.status(400).json({ success: false, error: 'Loại không hợp lệ' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// USERS MANAGEMENT
router.get('/users', async (req, res) => {
    try {
        const allUserIDs = global.data?.allUserID || [];
        const users = [];
        for (const uid of allUserIDs.slice(0, 500)) { // giới hạn 500 để tránh nặng trang
            const name = global.data?.userName?.get(uid) || String(uid);
            const bannedInfo = global.data?.userBanned?.get(uid);
            const banned = !!bannedInfo;
            users.push({ id: uid, name, banned });
        }
        res.render('users', { title: 'Quản lý User', users });
    } catch (error) {
        res.status(500).render('error', { title: 'Lỗi Server', error: error.message });
    }
});

// GROUPS MANAGEMENT
router.get('/groups', async (req, res) => {
    try {
        const threads = [];
        const allTIDs = global.data?.allThreadID || [];
        const rentFile = path.join(__dirname, '..', '..', 'modules', 'commands', 'data', 'thuebot.json');
        let rentData = [];
        try { if (fs.existsSync(rentFile)) rentData = JSON.parse(fs.readFileSync(rentFile, 'utf-8')); } catch {}
        for (const tid of allTIDs.slice(0, 500)) {
            const info = global.data?.threadInfo?.get(tid) || {};
            const name = info.threadName || tid;
            // Map dữ liệu thuê theo file thuebot.json
            const r = rentData.find(x => String(x.t_id) === String(tid));
            let rent = null;
            if (r) rent = { ownerId: r.id, startAt: r.time_start, endAt: r.time_end };
            threads.push({ id: tid, name, memberCount: info.participantIDs?.length || 0, rent });
        }
        res.render('groups', { title: 'Quản lý Nhóm', threads });
    } catch (error) {
        res.status(500).render('error', { title: 'Lỗi Server', error: error.message });
    }
});

router.post('/api/group/notify', async (req, res) => {
    try {
        const { threadId, message } = req.body || {};
        if (!threadId || !message) return res.status(400).json({ success: false, error: 'Thiếu threadId hoặc message' });
        if (!global.client?.api) return res.status(500).json({ success: false, error: 'API bot chưa sẵn sàng' });
        await global.client.api.sendMessage(String(message), String(threadId));
        return res.json({ success: true });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// RENT BOT MANAGEMENT
router.post('/api/group/rent/set', async (req, res) => {
    try {
        const { threadId, ownerId, startAt, endAt, note } = req.body || {};
        if (!threadId) return res.status(400).json({ success: false, error: 'Thiếu threadId' });
        const tid = String(threadId);
        const rentFile = path.join(__dirname, '..', '..', 'modules', 'commands', 'data', 'thuebot.json');
        let rentData = [];
        try { if (fs.existsSync(rentFile)) rentData = JSON.parse(fs.readFileSync(rentFile, 'utf-8')); } catch {}
        const idx = rentData.findIndex(x => String(x.t_id) === tid);
        const newItem = {
            id: ownerId ? String(ownerId) : null,
            t_id: tid,
            time_start: startAt || new Date().toLocaleDateString('vi-VN'),
            time_end: endAt || null
        };
        if (idx >= 0) rentData[idx] = newItem; else rentData.push(newItem);
        fs.writeFileSync(rentFile, JSON.stringify(rentData, null, 2), 'utf-8');
        return res.json({ success: true, data: newItem });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/api/group/rent/clear', async (req, res) => {
    try {
        const { threadId } = req.body || {};
        if (!threadId) return res.status(400).json({ success: false, error: 'Thiếu threadId' });
        const tid = String(threadId);
        const rentFile = path.join(__dirname, '..', '..', 'modules', 'commands', 'data', 'thuebot.json');
        let rentData = [];
        try { if (fs.existsSync(rentFile)) rentData = JSON.parse(fs.readFileSync(rentFile, 'utf-8')); } catch {}
        rentData = rentData.filter(x => String(x.t_id) !== tid);
        fs.writeFileSync(rentFile, JSON.stringify(rentData, null, 2), 'utf-8');
        return res.json({ success: true });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Extend rent days
router.post('/api/group/rent/extend', async (req, res) => {
    try {
        const { threadId, days } = req.body || {};
        if (!threadId || !days) return res.status(400).json({ success: false, error: 'Thiếu threadId hoặc days' });
        const tid = String(threadId);
        const plus = parseInt(days);
        if (isNaN(plus) || plus <= 0) return res.status(400).json({ success: false, error: 'days không hợp lệ' });
        const rentFile = path.join(__dirname, '..', '..', 'modules', 'commands', 'data', 'thuebot.json');
        let rentData = [];
        try { if (fs.existsSync(rentFile)) rentData = JSON.parse(fs.readFileSync(rentFile, 'utf-8')); } catch {}
        const item = rentData.find(x => String(x.t_id) === tid);
        if (!item) return res.status(404).json({ success: false, error: 'Chưa có thông tin thuê' });
        // time_end dạng DD/MM/YYYY → cộng ngày
        const parseVN = (s) => { const [d,m,y] = String(s||'').split('/').map(Number); return new Date(y, (m||1)-1, d||1); };
        const toVN = (d) => `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
        const end = item.time_end ? parseVN(item.time_end) : new Date();
        end.setDate(end.getDate() + plus);
        item.time_end = toVN(end);
        fs.writeFileSync(rentFile, JSON.stringify(rentData, null, 2), 'utf-8');
        return res.json({ success: true, data: item });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Get remaining days
router.get('/api/group/rent/status/:threadId', async (req, res) => {
    try {
        const tid = String(req.params.threadId);
        const rentFile = path.join(__dirname, '..', '..', 'modules', 'commands', 'data', 'thuebot.json');
        let rentData = [];
        try { if (fs.existsSync(rentFile)) rentData = JSON.parse(fs.readFileSync(rentFile, 'utf-8')); } catch {}
        const item = rentData.find(x => String(x.t_id) === tid);
        if (!item) return res.json({ success: true, data: { remainingDays: 0 } });
        const parseVN = (s) => { const [d,m,y] = String(s||'').split('/').map(Number); return new Date(y, (m||1)-1, d||1); };
        const now = new Date();
        const end = item.time_end ? parseVN(item.time_end) : now;
        const diff = Math.ceil((end - now) / (1000*60*60*24));
        return res.json({ success: true, data: { remainingDays: Math.max(diff, 0), item } });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/api/users', async (req, res) => {
    try {
        const q = (req.query.q || '').toLowerCase();
        const allUserIDs = global.data?.allUserID || [];
        const users = [];
        for (const uid of allUserIDs) {
            const name = global.data?.userName?.get(uid) || String(uid);
            if (!q || String(uid).includes(q) || String(name).toLowerCase().includes(q)) {
                const banned = !!(global.data?.userBanned?.has(uid));
                users.push({ id: uid, name, banned });
            }
            if (users.length >= 1000) break; // giới hạn
        }
        res.json({ success: true, data: users });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/api/user/:id', async (req, res) => {
    try {
        const uid = req.params.id;
        const name = global.data?.userName?.get(uid) || String(uid);
        const bannedInfo = global.data?.userBanned?.get(uid) || null;
        const data = {
            banned: !!bannedInfo,
            reason: bannedInfo?.reason || null,
            dateAdded: bannedInfo?.dateAdded || null
        };
        res.json({ success: true, data: { id: uid, name, data } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ADMIN MANAGEMENT
router.post('/api/admins/promote', async (req, res) => {
    try {
        const { id } = req.body || {};
        if (!id) return res.status(400).json({ success: false, error: 'Thiếu id' });
        const uid = String(id);
        const configPath = path.join(__dirname, '..', '..', 'config.json');
        const cfg = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        cfg.ADMINBOT = cfg.ADMINBOT || [];
        if (!cfg.ADMINBOT.includes(uid)) cfg.ADMINBOT.push(uid);
        fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), 'utf-8');
        if (global.config) {
            global.config.ADMINBOT = cfg.ADMINBOT;
        }
        return res.json({ success: true, data: { ADMINBOT: cfg.ADMINBOT } });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/api/admins/demote', async (req, res) => {
    try {
        const { id } = req.body || {};
        if (!id) return res.status(400).json({ success: false, error: 'Thiếu id' });
        const uid = String(id);
        const configPath = path.join(__dirname, '..', '..', 'config.json');
        const cfg = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        cfg.ADMINBOT = (cfg.ADMINBOT || []).filter(x => String(x) !== uid);
        fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), 'utf-8');
        if (global.config) {
            global.config.ADMINBOT = cfg.ADMINBOT;
        }
        return res.json({ success: true, data: { ADMINBOT: cfg.ADMINBOT } });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// BAN/UNBAN VIA WEB (BAN)
router.post('/api/ban', async (req, res) => {
    try {
        const { id, reason } = req.body || {};
        if (!id) return res.status(400).json({ success: false, error: 'Thiếu id' });
        const uid = String(id);
        const info = { reason: reason || 'Banned via web', dateAdded: new Date().toLocaleString('vi-VN') };
        // Cập nhật global
        if (!global.data) global.data = {};
        if (!global.data.userBanned) global.data.userBanned = new Map();
        global.data.userBanned.set(uid, info);
        // Thử cập nhật DB nếu có Users controller
        try {
            if (global.client?.models && global.client?.api) {
                const UsersController = require('../../includes/controllers/users')({ models: global.client.models, api: global.client.api });
                const current = (await UsersController.getData(uid)) || { userID: uid, data: {} };
                const data = current.data || {};
                data.banned = true;
                data.reason = info.reason;
                data.dateAdded = info.dateAdded;
                await UsersController.setData(uid, { data });
            }
        } catch {}
        return res.json({ success: true });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Activate key (renkey) giống lệnh thuê bot bằng key
router.post('/api/group/rent/activateKey', async (req, res) => {
    try {
        const { threadId, key, ownerId } = req.body || {};
        if (!threadId || !key) return res.status(400).json({ success: false, error: 'Thiếu threadId hoặc key' });
        const tid = String(threadId);
        const keysFile = path.join(__dirname, '..', '..', 'modules', 'commands', 'data', 'keysData.json');
        const rentFile = path.join(__dirname, '..', '..', 'modules', 'commands', 'data', 'thuebot.json');

        let keysData = [];
        if (fs.existsSync(keysFile)) {
            try { keysData = JSON.parse(fs.readFileSync(keysFile, 'utf-8')); } catch {}
        }
        let rentData = [];
        if (fs.existsSync(rentFile)) {
            try { rentData = JSON.parse(fs.readFileSync(rentFile, 'utf-8')); } catch {}
        }

        // Nhóm đã kích hoạt chưa
        if (rentData.some(x => String(x.t_id) === tid)) {
            return res.status(400).json({ success: false, error: 'Nhóm đã kích hoạt thuê bot' });
        }

        // Key
        const idx = keysData.findIndex(k => String(k.key).trim() === String(key).trim());
        if (idx < 0) return res.status(404).json({ success: false, error: 'Key không tồn tại' });
        if (keysData[idx].used) return res.status(400).json({ success: false, error: 'Key đã được sử dụng' });

        const durationDays = parseInt(keysData[idx].duration) || 0;
        if (durationDays <= 0) return res.status(400).json({ success: false, error: 'Key không hợp lệ (duration)' });

        const time_start = moment().tz('Asia/Ho_Chi_Minh').format('DD/MM/YYYY');
        const time_end = moment().tz('Asia/Ho_Chi_Minh').add(durationDays, 'days').format('DD/MM/YYYY');

        // Ghi thuê
        const item = { id: ownerId ? String(ownerId) : 'web', t_id: tid, time_start, time_end };
        rentData.push(item);
        fs.writeFileSync(rentFile, JSON.stringify(rentData, null, 2), 'utf-8');

        // Đánh dấu key đã dùng
        keysData[idx].used = true;
        fs.writeFileSync(keysFile, JSON.stringify(keysData, null, 2), 'utf-8');

        // Cập nhật biệt danh bot
        try {
            if (global.client?.api) {
                const prefix = (global.data?.threadData?.get(tid) || {}).PREFIX || global.config?.PREFIX || '!';
                const nick = `[ ${prefix} ] • ${(global.config?.BOTNAME) ? global.config.BOTNAME : 'Bot'} | HSD: ${time_end}`;
                await global.client.api.changeNickname(nick, tid, global.client.api.getCurrentUserID());
            }
        } catch {}

        return res.json({ success: true, data: item });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Create new key on web
router.post('/api/keys/create', async (req, res) => {
    try {
        const { durationDays } = req.body || {};
        const days = parseInt(durationDays);
        if (isNaN(days) || days <= 0) {
            return res.status(400).json({ success: false, error: 'durationDays không hợp lệ' });
        }
        const keysFile = path.join(__dirname, '..', '..', 'modules', 'commands', 'data', 'keysData.json');
        let keysData = [];
        if (fs.existsSync(keysFile)) {
            try { keysData = JSON.parse(fs.readFileSync(keysFile, 'utf-8')); } catch {}
        }
        const randomPart = crypto.randomBytes(2).toString('hex');
        const newKey = `kzi_${randomPart}`;
        keysData.push({ key: newKey, used: false, duration: days });
        fs.writeFileSync(keysFile, JSON.stringify(keysData, null, 2), 'utf-8');
        return res.json({ success: true, data: { key: newKey, duration: days } });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// ==================== BOT MANAGEMENT APIs ====================

// Bot Control APIs
router.post('/api/bot/restart', async (req, res) => {
    try {
        // Stop bot trước
        await global.stopBot();
        
        // Đợi một chút rồi start lại
        setTimeout(async () => {
            await global.startBot();
        }, 2000);
        
        return res.json({ 
            success: true, 
            message: 'Bot đang được restart... Web vẫn hoạt động bình thường.' 
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/api/bot/stop', async (req, res) => {
    try {
        // Sử dụng global function để stop bot
        const result = await global.stopBot();
        
        if (result) {
            return res.json({ 
                success: true, 
                message: 'Bot đã được dừng. Web vẫn hoạt động bình thường.' 
            });
        } else {
            return res.status(500).json({ 
                success: false, 
                error: 'Lỗi khi dừng bot' 
            });
        }
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Start bot
router.post('/api/bot/start', async (req, res) => {
    try {
        // Chỉ start bot nếu chưa có API
        if (!global.client?.api) {
            try {
                // Check cookie first
                const cookiePath = path.join(__dirname, '..', '..', 'cookie.txt');
                if (!fs.existsSync(cookiePath)) {
                    return res.status(400).json({ 
                        success: false, 
                        error: 'Cookie file không tồn tại. Vui lòng thêm cookie trước.' 
                    });
                }
                
                const cookieContent = fs.readFileSync(cookiePath, 'utf-8');
                if (!cookieContent.trim()) {
                    return res.status(400).json({ 
                        success: false, 
                        error: 'Cookie file trống. Vui lòng thêm cookie trước.' 
                    });
                }
                
                // Sử dụng global function để start bot
                console.log('Đang gọi global.startBot()...');
                console.log('global.startBot type:', typeof global.startBot);
                
                if (typeof global.startBot !== 'function') {
                    return res.status(500).json({ 
                        success: false, 
                        error: 'global.startBot không được định nghĩa' 
                    });
                }
                
                const result = await global.startBot();
                console.log('Kết quả startBot:', result, 'err:', global.lastStartError);
                
                if (result) {
                    return res.json({ 
                        success: true, 
                        message: 'Bot đang được khởi động...' 
                    });
                } else {
                    return res.status(500).json({ 
                        success: false, 
                        error: global.lastStartError || 'Lỗi khi khởi động bot' 
                    });
                }
                
            } catch (error) {
                console.error('Lỗi khi start bot:', error);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Lỗi khi khởi động bot: ' + error.message 
                });
            }
        } else {
            return res.json({ 
                success: true, 
                message: 'Bot đã đang chạy rồi!' 
            });
        }
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Reload modules without full restart
router.post('/api/bot/reload', async (req, res) => {
    try {
        const { type } = req.body || {}; // 'commands', 'events', 'config', 'all'
        
        if (!type || type === 'all') {
            // Reload config
            const configPath = path.join(__dirname, '..', '..', 'config.json');
            delete require.cache[require.resolve(configPath)];
            global.config = require(configPath);
            
            // Reload language
            const { readFileSync } = require('fs-extra');
            const langPath = path.join(__dirname, '..', '..', 'languages', `${global.config.language || "en"}.lang`);
            const langFile = readFileSync(langPath, { encoding: 'utf8' }).split(/\r?\n|\r/);
            const langData = langFile.filter(item => item.indexOf('#') != 0 && item != '');
            global.language = {};
            for (const item of langData) {
                const getSeparator = item.indexOf('=');
                const itemKey = item.slice(0, getSeparator);
                const itemValue = item.slice(getSeparator + 1, item.length);
                const head = itemKey.slice(0, itemKey.indexOf('.'));
                const key = itemKey.replace(head + '.', '');
                const value = itemValue.replace(/\\n/gi, '\n');
                if (typeof global.language[head] == "undefined") global.language[head] = new Object();
                global.language[head][key] = value;
            }
        }
        
        if (type === 'commands' || type === 'all') {
            // Clear và reload commands
            global.client.commands.clear();
            global.client.cooldowns.clear();
            
            const { readdirSync } = require('fs-extra');
            const { join } = require('path');
            const commandPath = join(__dirname, '..', '..', 'modules', 'commands');
            const commands = readdirSync(commandPath).filter(file => file.endsWith('.js') && !file.includes('example') && !global.config.commandDisabled.includes(file));
            
            let loadedCount = 0;
            for (const file of commands) {
                try {
                    delete require.cache[require.resolve(join(commandPath, file))];
                    const command = require(join(commandPath, file));
                    if (command.config && command.run) {
                        global.client.commands.set(command.config.name, command);
                        loadedCount++;
                    }
                } catch (error) {
                    console.error(`Lỗi reload command ${file}:`, error.message);
                }
            }
            
            console.log(`✅ Đã reload ${loadedCount} commands`);
        }
        
        if (type === 'events' || type === 'all') {
            // Clear và reload events
            global.client.events.clear();
            global.client.eventRegistered = [];
            
            const { readdirSync } = require('fs-extra');
            const { join } = require('path');
            const eventPath = join(__dirname, '..', '..', 'modules', 'events');
            const events = readdirSync(eventPath).filter(file => file.endsWith('.js') && !file.includes('example') && !global.config.eventDisabled.includes(file));
            
            let loadedCount = 0;
            for (const file of events) {
                try {
                    delete require.cache[require.resolve(join(eventPath, file))];
                    const event = require(join(eventPath, file));
                    if (event.config && event.handleEvent) {
                        global.client.events.set(event.config.name, event);
                        loadedCount++;
                    }
                } catch (error) {
                    console.error(`Lỗi reload event ${file}:`, error.message);
                }
            }
            
            console.log(`✅ Đã reload ${loadedCount} events`);
        }
        
        return res.json({ 
            success: true, 
            message: `Đã reload ${type || 'all'} thành công` 
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Cookie Management
router.get('/api/bot/cookie', async (req, res) => {
    try {
        const cookiePath = path.join(__dirname, '..', '..', 'cookie.txt');
        if (fs.existsSync(cookiePath)) {
            const cookieContent = fs.readFileSync(cookiePath, 'utf-8');
            return res.json({ 
                success: true, 
                data: { 
                    exists: true, 
                    size: cookieContent.length,
                    preview: cookieContent.substring(0, 100) + '...'
                } 
            });
        } else {
            return res.json({ 
                success: true, 
                data: { exists: false } 
            });
        }
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/api/bot/cookie', async (req, res) => {
    try {
        const { cookieContent } = req.body || {};
        if (!cookieContent) {
            return res.status(400).json({ success: false, error: 'Thiếu nội dung cookie' });
        }
        
        const cookiePath = path.join(__dirname, '..', '..', 'cookie.txt');
        
        // Xóa toàn bộ nội dung cũ và thay bằng nội dung mới
        fs.writeFileSync(cookiePath, cookieContent, 'utf-8');
        
        // Restart bot sau khi thay cookie
        if (global.client?.api) {
            try {
                await global.client.api.logout();
                global.client.api = null;
                
                // Reconnect với cookie mới
                const login = require('@dongdev/fca-unofficial');
                const { parseCookies } = require(path.join(__dirname, '..', '..', 'utils', 'func'));
                
                login({ appState: parseCookies(cookieContent)}, async (loginError, api) => {
                    if (loginError) {
                        console.error('Lỗi đăng nhập với cookie mới:', loginError);
                        return;
                    }
                    
                    api.setOptions(global.config.FCAOption);
                    global.client.api = api;
                    global.client.timeStart = new Date().getTime();
                    
                    console.log('✅ Bot đã kết nối với cookie mới!');
                });
                
            } catch (error) {
                console.error('Lỗi khi restart bot với cookie mới:', error);
            }
        }
        
        return res.json({ 
            success: true, 
            message: 'Cookie đã được thay thế và bot đang kết nối lại...' 
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Config Management
router.get('/api/bot/config', async (req, res) => {
    try {
        const configPath = path.join(__dirname, '..', '..', 'config.json');
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        
        // Chỉ trả về các field cần thiết, ẩn thông tin nhạy cảm
        const safeConfig = {
            PREFIX: config.PREFIX,
            BOTNAME: config.BOTNAME,
            ADMINBOT: config.ADMINBOT,
            NDH: config.NDH,
            SUPPERADMIN: config.SUPPERADMIN,
            language: config.language,
            DeveloperMode: config.DeveloperMode,
            commandDisabled: config.commandDisabled,
            version: config.version
        };
        
        return res.json({ success: true, data: safeConfig });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/api/bot/config', async (req, res) => {
    try {
        const { field, value } = req.body || {};
        if (!field) {
            return res.status(400).json({ success: false, error: 'Thiếu field cần cập nhật' });
        }
        
        const configPath = path.join(__dirname, '..', '..', 'config.json');
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        
        // Validate và cập nhật config
        switch (field) {
            case 'PREFIX':
                if (typeof value !== 'string' || value.length > 5) {
                    return res.status(400).json({ success: false, error: 'Prefix không hợp lệ' });
                }
                config.PREFIX = value;
                if (global.config) global.config.PREFIX = value;
                break;
                
            case 'BOTNAME':
                if (typeof value !== 'string' || value.length > 50) {
                    return res.status(400).json({ success: false, error: 'Tên bot không hợp lệ' });
                }
                config.BOTNAME = value;
                if (global.config) global.config.BOTNAME = value;
                break;
                
            case 'ADMINBOT':
                if (!Array.isArray(value)) {
                    return res.status(400).json({ success: false, error: 'ADMINBOT phải là mảng' });
                }
                config.ADMINBOT = value;
                if (global.config) global.config.ADMINBOT = value;
                break;
                
            case 'language':
                if (!['vi', 'en'].includes(value)) {
                    return res.status(400).json({ success: false, error: 'Ngôn ngữ không được hỗ trợ' });
                }
                config.language = value;
                if (global.config) global.config.language = value;
                break;
                
            case 'DeveloperMode':
                config.DeveloperMode = Boolean(value);
                if (global.config) global.config.DeveloperMode = Boolean(value);
                break;
                
            default:
                return res.status(400).json({ success: false, error: 'Field không được phép cập nhật' });
        }
        
        // Lưu config
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
        
        return res.json({ 
            success: true, 
            message: `${field} đã được cập nhật thành công`,
            data: { field, value }
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Admin Management
router.post('/api/bot/admin/add', async (req, res) => {
    try {
        const { adminId } = req.body || {};
        if (!adminId) {
            return res.status(400).json({ success: false, error: 'Thiếu adminId' });
        }
        
        const configPath = path.join(__dirname, '..', '..', 'config.json');
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        
        if (!config.ADMINBOT.includes(adminId)) {
            config.ADMINBOT.push(adminId);
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
            
            if (global.config) {
                global.config.ADMINBOT = config.ADMINBOT;
            }
        }
        
        return res.json({ 
            success: true, 
            message: 'Admin đã được thêm thành công',
            data: { adminId, totalAdmins: config.ADMINBOT.length }
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/api/bot/admin/remove', async (req, res) => {
    try {
        const { adminId } = req.body || {};
        if (!adminId) {
            return res.status(400).json({ success: false, error: 'Thiếu adminId' });
        }
        
        const configPath = path.join(__dirname, '..', '..', 'config.json');
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        
        config.ADMINBOT = config.ADMINBOT.filter(id => id !== adminId);
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
        
        if (global.config) {
            global.config.ADMINBOT = config.ADMINBOT;
        }
        
        return res.json({ 
            success: true, 
            message: 'Admin đã được xóa thành công',
            data: { adminId, totalAdmins: config.ADMINBOT.length }
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Bot Status
router.get('/api/bot/status', async (req, res) => {
    try {
        const status = {
            isOnline: !!global.client?.api,
            uptime: global.client?.timeStart ? Date.now() - global.client.timeStart : 0,
            memoryUsage: process.memoryUsage(),
            pid: process.pid,
            platform: process.platform,
            nodeVersion: process.version,
            apiStatus: global.client?.api ? 'connected' : 'disconnected',
            cookieStatus: await checkCookieStatus()
        };
        
        return res.json({ success: true, data: status });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Check cookie status
async function checkCookieStatus() {
    try {
        const cookiePath = path.join(__dirname, '..', '..', 'cookie.txt');
        if (!fs.existsSync(cookiePath)) {
            return { valid: false, error: 'Cookie file không tồn tại' };
        }
        
        const cookieContent = fs.readFileSync(cookiePath, 'utf-8');
        if (!cookieContent.trim()) {
            return { valid: false, error: 'Cookie file trống' };
        }
        
        // Try to parse cookie
        try {
            const { parseCookies } = require(path.join(__dirname, '..', '..', 'utils', 'func'));
            const appState = parseCookies(cookieContent);
            
            if (!appState || Object.keys(appState).length === 0) {
                return { valid: false, error: 'Cookie không hợp lệ hoặc đã hết hạn' };
            }
            
            return { valid: true, error: null };
        } catch (parseError) {
            return { valid: false, error: 'Cookie không thể parse: ' + parseError.message };
        }
    } catch (error) {
        return { valid: false, error: 'Lỗi kiểm tra cookie: ' + error.message };
    }
}

// Download config file
router.get('/api/bot/download/:fileType', async (req, res) => {
    try {
        const { fileType } = req.params;
        let filePath, fileName;
        
        switch (fileType) {
            case 'cookie':
                filePath = path.join(__dirname, '..', '..', 'cookie.txt');
                fileName = 'cookie.txt';
                break;
            case 'config':
                filePath = path.join(__dirname, '..', '..', 'config.json');
                fileName = 'config.json';
                break;
            default:
                return res.status(400).json({ success: false, error: 'Loại file không hợp lệ' });
        }
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ success: false, error: 'File không tồn tại' });
        }
        
        res.download(filePath, fileName);
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// Get file info
router.get('/api/bot/file-info/:fileType', async (req, res) => {
    try {
        const { fileType } = req.params;
        let filePath;
        
        switch (fileType) {
            case 'cookie':
                filePath = path.join(__dirname, '..', '..', 'cookie.txt');
                break;
            case 'config':
                filePath = path.join(__dirname, '..', '..', 'config.json');
                break;
            default:
                return res.status(400).json({ success: false, error: 'Loại file không hợp lệ' });
        }
        
        if (fs.existsSync(filePath)) {
            const stats = fs.statSync(filePath);
            const content = fs.readFileSync(filePath, 'utf-8');
            
            return res.json({
                success: true,
                data: {
                    exists: true,
                    size: stats.size,
                    modified: stats.mtime,
                    preview: content.substring(0, 200) + (content.length > 200 ? '...' : '')
                }
            });
        } else {
            return res.json({
                success: true,
                data: { exists: false }
            });
        }
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});