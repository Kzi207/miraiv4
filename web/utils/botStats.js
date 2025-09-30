const fs = require('fs-extra');
const path = require('path');
const moment = require('moment-timezone');

// Hàm để lấy thống kê bot
async function getBotStats() {
    try {
        const stats = {
            // Thông tin cơ bản
            botName: 'Mirai Bot V3',
            version: '3.0.0',
            uptime: getUptime(),
            status: 'online',
            
            // Thời gian
            startTime: global.client?.timeStart ? new Date(global.client.timeStart).toLocaleString('vi-VN') : 'Không xác định',
            currentTime: new Date().toLocaleString('vi-VN'),
            
            // Lệnh
            commands: await getCommandsList(),
            totalCommands: 0,
            activeCommands: 0,
            
            // Thống kê sử dụng
            totalUsers: global.data?.allUserID?.length || 0,
            totalThreads: global.data?.allThreadID?.length || 0,
            bannedUsers: global.data?.userBanned?.size || 0,
            bannedThreads: global.data?.threadBanned?.size || 0,
            
            // Cấu hình
            prefix: global.config?.PREFIX || '!',
            language: global.config?.language || 'vi',
            developerMode: global.config?.DeveloperMode || false,
            
            // Database
            databaseStatus: 'connected',
            
            // Memory usage
            memoryUsage: process.memoryUsage(),
            
            // API status
            apiStatus: global.client?.api ? 'connected' : 'disconnected'
        };
        
        stats.totalCommands = stats.commands.length;
        stats.activeCommands = stats.commands.filter(cmd => !cmd.disabled).length;
        
        return stats;
    } catch (error) {
        console.error('Lỗi khi lấy thống kê bot:', error);
        throw error;
    }
}

// Hàm tính thời gian hoạt động
function getUptime() {
    if (!global.client?.timeStart) return 'Không xác định';
    
    const startTime = global.client.timeStart;
    const now = Date.now();
    const uptimeMs = now - startTime;
    
    const days = Math.floor(uptimeMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((uptimeMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((uptimeMs % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((uptimeMs % (1000 * 60)) / 1000);
    
    return `${days} ngày, ${hours} giờ, ${minutes} phút, ${seconds} giây`;
}

// Hàm lấy danh sách lệnh
async function getCommandsList() {
    try {
        const commands = [];
        
        if (global.client?.commands) {
            for (const [name, command] of global.client.commands) {
                commands.push({
                    name: name,
                    category: command.config?.commandCategory || 'Khác',
                    description: command.config?.description || 'Không có mô tả',
                    usage: command.config?.usage || '',
                    aliases: command.config?.aliases || [],
                    cooldown: command.config?.cooldown || 0,
                    permissions: command.config?.permissions || [],
                    disabled: global.config?.commandDisabled?.includes(name) || false,
                    hasRun: typeof command.run === 'function'
                });
            }
        }
        
        // Sắp xếp theo tên
        return commands.sort((a, b) => a.name.localeCompare(b.name));
    } catch (error) {
        console.error('Lỗi khi lấy danh sách lệnh:', error);
        return [];
    }
}

// Hàm lấy thống kê realtime
function getRealtimeStats() {
    return {
        timestamp: new Date().toISOString(),
        uptime: getUptime(),
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
        apiStatus: global.client?.api ? 'connected' : 'disconnected'
    };
}

module.exports = {
    getBotStats,
    getRealtimeStats,
    getCommandsList
};
