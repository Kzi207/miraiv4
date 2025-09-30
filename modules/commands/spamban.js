module.exports.config = {
    name: "spamban",
    version: "2.0.0",
    hasPermssion: 3, 
    credits: "NTKhang, mod by H.Thanh, updated by Assistant",
    description: "Tự động ban người dùng nếu spam tin nhắn",
    commandCategory: "Admin",
    usages: "Hiển thị thông báo cơ chế spamban",
    cooldowns: 5
};

module.exports.run = ({api, event}) => {
  return api.sendMessage("𝗦𝗣𝗔𝗠𝗕𝗢𝗧 - Bạn sẽ bị ban nếu spam Bot", event.threadID, event.messageID);
};
module.exports.handleEvent = async ({ Users, api, event})=> {
    const moment = require("moment-timezone"); 
    let { senderID, threadID } = event;
    if (!senderID || !threadID) return;
    if (senderID == api.getCurrentUserID()) return;

    const threadInfo = await api.getThreadInfo(threadID).catch(() => null);
    const threadName = threadInfo?.threadName || "Tên không tồn tại";
    const time = moment.tz("Asia/Ho_Chi_minh").format("DD/MM/YYYY HH:mm:ss");

    // Thiết lập 2 tin/5 giây
    const so_lan_spam = 2;
    const thoi_gian_spam = 5000; // ms

    if (!global.client.autoban) global.client.autoban = {};
    if (!global.client.autoban[senderID]) {
        global.client.autoban[senderID] = { timeStart: Date.now(), number: 0 };
    }

    // Đếm tất cả tin nhắn, không phụ thuộc prefix
    if ((global.client.autoban[senderID].timeStart + thoi_gian_spam) <= Date.now()) {
        global.client.autoban[senderID] = { timeStart: Date.now(), number: 1 };
        return;
    }

    global.client.autoban[senderID].number++;
    if (global.client.autoban[senderID].number < so_lan_spam) return;

    // Ban ngay khi >= 2 tin trong 5 giây
    let dataUser = await Users.getData(senderID) || {};
    let data = dataUser.data || {};
    if (data && data.banned === true) return;

    data.banned = true;
    data.reason = `Spam ${so_lan_spam} tin/5 giây`;
    data.dateAdded = time;
    await Users.setData(senderID, { data });
    global.data.userBanned.set(senderID, { reason: data.reason, dateAdded: data.dateAdded });
    global.client.autoban[senderID] = { timeStart: Date.now(), number: 0 };

    api.sendMessage(`⛔ Đã ban do spam\n👤 Tên: ${dataUser.name}\n🆔 ID: ${senderID}\n🧩 Lý do: ${data.reason}\n⏰ Thời gian: ${time}`, threadID);
    for (let idAdmin of global.config.ADMINBOT) {
        api.sendMessage(`◆━BOT THÔNG BÁO━◆\n\n➣ Người dùng spam 2 tin/5 giây\n• Tên: ${dataUser.name}\n• ID: ${senderID}\n• Nhóm: ${threadName}\n• ThreadID: ${threadID}\n• Thời gian: ${time}`, idAdmin);
    }
};