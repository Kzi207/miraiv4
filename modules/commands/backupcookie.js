const fs = require('fs');
const path = require('path');

module.exports.config = {
    name: "backupcookie",
    version: "1.0.0",
    hasPermission: 3,
    credits: "DongDev",
    description: "Backup cookie hiện tại",
    commandCategory: "Admin",
    usages: "[]",
    cooldowns: 5,
    images: [],
};

module.exports.run = async ({ api: a, event: e, args: q }) => {
    const { threadID: tid, messageID: mid } = e;
    const cookiePath = path.join(__dirname, '../../cookie.txt');
    const backupPath = path.join(__dirname, '../../cookie_backup.txt');

    try {
        // Kiểm tra cookie có tồn tại không
        if (!fs.existsSync(cookiePath)) {
            a.sendMessage('❌ Không tìm thấy file cookie.txt', tid, mid);
            return;
        }

        // Đọc cookie hiện tại
        const currentCookie = fs.readFileSync(cookiePath, 'utf-8');
        
        if (!currentCookie.trim()) {
            a.sendMessage('❌ Cookie hiện tại đang trống', tid, mid);
            return;
        }

        // Backup cookie
        fs.writeFileSync(backupPath, currentCookie, 'utf-8');
        
        // Lấy thông tin file
        const stats = fs.statSync(cookiePath);
        const fileSize = (stats.size / 1024).toFixed(2);
        
        a.sendMessage(`✅ Cookie đã được backup thành công!\n\n📁 File: cookie_backup.txt\n📊 Kích thước: ${fileSize} KB\n⏰ Thời gian: ${new Date().toLocaleString('vi-VN')}`, tid, mid);
        
    } catch (error) {
        console.error('Error:', error);
        a.sendMessage('❎ Có lỗi xảy ra khi backup cookie', tid, mid);
    }
};
