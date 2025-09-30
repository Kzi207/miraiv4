const fs = require('fs');
const path = require('path');

module.exports.config = {
 name: "cookie",
 version: "1.0.2",
 hasPermission: 3,
 credits: "DongDev",
 description: "Thay cookie và tự động restart bot",
 commandCategory: "Admin",
 usages: "[cookie_content]",
 cooldowns: 10,
 images: [],
};

module.exports.run = async ({ api: a, event: e, args: q }) => {
 const { threadID: tid, messageID: mid } = e;
 const filePath = path.join(__dirname, '../../cookie.txt');

 if (!q.length) {
 a.sendMessage('⚠️ Vui lòng nhập cookie để thay đổi\n\nCú pháp: !cookie [nội_dung_cookie]', tid, mid);
 return;
 }

 try {
 // Lấy cookie từ args
 const newCookie = q.join(" ");
 
 // Xóa toàn bộ nội dung cũ và thay bằng cookie mới
 fs.writeFileSync(filePath, newCookie, 'utf-8');
 
 a.sendMessage('☑️ Cookie đã được thay đổi thành công!\n🔄 Bot đang restart...', tid, mid);
 
 // Restart bot sau khi thay cookie
 setTimeout(async () => {
  try {
   // Disconnect bot hiện tại
   await a.logout();
   global.client.api = null;
   
   // Reset global data
   global.data = {
    threadInfo: new Map(),
    threadData: new Map(),
    userName: new Map(),
    userBanned: new Map(),
    threadBanned: new Map(),
    commandBanned: new Map(),
    threadAllowNSFW: new Array(),
    allUserID: new Array(),
    allCurrenciesID: new Array(),
    allThreadID: new Array()
   };
   
   // Clear commands và events
   global.client.commands.clear();
   global.client.events.clear();
   global.client.cooldowns.clear();
   global.client.eventRegistered = [];
   global.client.handleReaction = [];
   global.client.handleReply = [];
   
   // Reload config
   delete require.cache[require.resolve('../../config.json')];
   global.config = require('../../config.json');
   
   // Reload language
   const { readFileSync } = require('fs-extra');
   const langPath = path.join(__dirname, '../../languages', `${global.config.language || "en"}.lang`);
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
   
   // Reload modules
   const { readdirSync } = require('fs-extra');
   const { join } = require('path');
   
   // Load commands
   const commandPath = join(__dirname, '../commands');
   const commands = readdirSync(commandPath).filter(file => file.endsWith('.js') && !file.includes('example') && !global.config.commandDisabled.includes(file));
   for (const file of commands) {
    try {
     delete require.cache[require.resolve(join(commandPath, file))];
     const command = require(join(commandPath, file));
     if (command.config && command.run) {
      global.client.commands.set(command.config.name, command);
     }
    } catch (error) {
     console.error(`Lỗi load command ${file}:`, error.message);
    }
   }
   
   // Load events
   const eventPath = join(__dirname, '../events');
   const events = readdirSync(eventPath).filter(file => file.endsWith('.js') && !file.includes('example') && !global.config.eventDisabled.includes(file));
   for (const file of events) {
    try {
     delete require.cache[require.resolve(join(eventPath, file))];
     const event = require(join(eventPath, file));
     if (event.config && event.handleEvent) {
      global.client.events.set(event.config.name, event);
     }
    } catch (error) {
     console.error(`Lỗi load event ${file}:`, error.message);
    }
   }
   
   // Reconnect bot với cookie mới
   const login = require('@dongdev/fca-unofficial');
   const { parseCookies } = require('../../utils/func');
   
   login({ appState: parseCookies(newCookie)}, async (loginError, newApi) => {
    if (loginError) {
     console.error('Lỗi đăng nhập với cookie mới:', loginError);
     return;
    }
    
    newApi.setOptions(global.config.FCAOption);
    global.client.api = newApi;
    global.client.timeStart = new Date().getTime();
    
    console.log('✅ Bot đã được restart với cookie mới!');
   });
   
  } catch (error) {
   console.error('Lỗi trong quá trình restart:', error);
  }
 }, 2000);
 
 } catch (error) {
 console.error('Error:', error);
 a.sendMessage('❎ Có lỗi xảy ra khi thay đổi cookie', tid, mid);
 }
};