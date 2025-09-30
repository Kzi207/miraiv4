const { readdirSync, readFileSync, writeFileSync, existsSync, unlinkSync, rm } = require("fs-extra");
const { join, resolve } = require("path");
const { execSync } = require('child_process');
const logger = require("./utils/log.js");
//const login = require("../fca-unofficial");
const login = require('@dongdev/fca-unofficial')
const fs = require('fs-extra');
const moment = require('moment-timezone');

// Export function để web có thể khởi động bot
global.startBot = async function() {
    try {
        console.log('🤖 Đang khởi động bot...');
        logger('🤖 Đang khởi động bot...', '[ BOT ] >');
        // Ensure global.client exists before loading modules
        if (!global.client) {
            global.client = {
                commands: new Map(),
                events: new Map(),
                cooldowns: new Map(),
                eventRegistered: [],
                handleReaction: [],
                handleReply: []
            };
        }
        const path = require('path');
        
        // Load config
        console.log('Loading config...');
        const configPath = path.join(__dirname, 'config.json');
        global.config = require(configPath);
        console.log('Config loaded:', global.config ? 'OK' : 'FAILED');
        
        // Load language
        console.log('Loading language...');
        const { readFileSync } = require('fs-extra');
        const langPath = path.join(__dirname, 'languages', `${global.config.language || "en"}.lang`);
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
        console.log('Language loaded:', global.language ? 'OK' : 'FAILED');
        
        // Load modules
        const { readdirSync } = require('fs-extra');
        const { join } = require('path');
        
        // Load commands
        const commandPath = join(__dirname, 'modules', 'commands');
        const commands = readdirSync(commandPath).filter(file => file.endsWith('.js') && !file.includes('example') && !global.config.commandDisabled.includes(file));
        for (const file of commands) {
            try {
                const command = require(join(commandPath, file));
                if (command.config && command.run) {
                    global.client.commands.set(command.config.name, command);
                }
            } catch (error) {
                console.error(`Lỗi load command ${file}:`, error.message);
            }
        }
        
        // Load events
        const eventPath = join(__dirname, 'modules', 'events');
        const events = readdirSync(eventPath).filter(file => file.endsWith('.js') && !file.includes('example') && !global.config.eventDisabled.includes(file));
        for (const file of events) {
            try {
                const event = require(join(eventPath, file));
                if (event.config && event.handleEvent) {
                    global.client.events.set(event.config.name, event);
                }
            } catch (error) {
                console.error(`Lỗi load event ${file}:`, error.message);
            }
        }
        
        // Initialize global data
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
        
        // Start bot
        const login = require('@dongdev/fca-unofficial');
        const { parseCookies } = require('./utils/func');
        const fs = require('fs-extra');

        const cookiePath = path.join(__dirname, 'cookie.txt');
        const cookieContent = fs.readFileSync(cookiePath, 'utf8');
        const appState = parseCookies(cookieContent);

        const loggedIn = await new Promise((resolve) => {
            login({ appState }, async (loginError, api) => {
                if (loginError) {
                    const msg = (loginError && (loginError.error || loginError.message)) ? (loginError.error || loginError.message) : String(loginError);
                    console.error('Lỗi đăng nhập:', msg);
                    global.lastStartError = msg;
                    global.client.api = null;
                    return resolve(false);
                }

                try {
                    api.setOptions(global.config.FCAOption);
                    global.client.api = api;
                    global.client.timeStart = new Date().getTime();

                    // Kết nối database và khởi tạo models
                    try {
                        const { Sequelize, sequelize } = require('./includes/database');
                        await sequelize.authenticate();
                        const models = require('./includes/database/model')({ Sequelize, sequelize });
                        global.client.models = models;
                        logger(global.getText ? global.getText('mirai', 'successConnectDatabase') : 'Kết nối DB thành công', '[ DATABASE ]');
                    } catch (dbErr) {
                        const msg = dbErr?.message || String(dbErr);
                        console.error('Lỗi kết nối Database:', msg);
                        global.lastStartError = msg;
                        return resolve(false);
                    }

                    // Gắn listener chính xác theo kiến trúc includes/listen
                    try {
                        const listenHandler = require('./includes/listen')({ api, models: global.client.models });
                        const listenerCallback = (error, event) => {
                            if (error) {
                                console.error('listenMqtt error:', error);
                                return;
                            }
                            if (!event || !event.threadID) return;
                            try { return listenHandler(event); } catch (e) { console.error('listen handler error:', e?.message || e); }
                        };
                        global.handleListen = api.listenMqtt(listenerCallback);
                    } catch (attachErr) {
                        console.error('Lỗi gắn listener:', attachErr?.message || attachErr);
                        global.lastStartError = attachErr?.message || String(attachErr);
                        return resolve(false);
                    }

                    const userId = global.client.api.getCurrentUserID();
                    logger(`Đăng nhập thành công - (${userId})`, '[ LOGIN ] >');
                    logger(`Bot đang hoạt động với ${global.client.commands.size} lệnh và ${global.client.events.size} sự kiện`, '[ BOT ] >');
                    return resolve(true);
                } catch (setOptErr) {
                    const msg = setOptErr?.message || String(setOptErr);
                    console.error('Lỗi setOptions:', msg);
                    global.lastStartError = msg;
                    global.client.api = null;
                    return resolve(false);
                }
            });
        });

        return loggedIn;
    } catch (error) {
        console.error('Lỗi khi khởi động bot:', error);
        logger(`Lỗi khi khởi động bot: ${error.message}`, '[ BOT ] >');
        global.lastStartError = error?.message || String(error);
        global.client.api = null;
        return false;
    }
};

// Export function để web có thể dừng bot
global.stopBot = async function() {
    try {
        if (global.client?.api) {
            await global.client.api.logout();
            global.client.api = null;
            
            logger('Bot đã được dừng', '[ BOT ] >');
        }
        return true;
    } catch (error) {
        logger(`Lỗi khi dừng bot: ${error.message}`, '[ BOT ] >');
        return false;
    }
};

// Import web server
const webServer = require('./web/server.js');

if (!fs.existsSync('./utils/data')) {
  fs.mkdirSync('./utils/data', { recursive: true });
}
global.client = {
  commands: new Map(),
  events: new Map(),
  cooldowns: new Map(),
  eventRegistered: [],
  handleReaction: [],
  handleReply: [],
  mainPath: process.cwd(),
  configPath: "",
  getTime: option => moment.tz("Asia/Ho_Chi_minh").format({ seconds: "ss", minutes: "mm", hours: "HH", date: "DD", month: "MM", year: "YYYY", fullHour: "HH:mm:ss", fullYear: "DD/MM/YYYY", fullTime: "HH:mm:ss DD/MM/YYYY" }[option])
};
global.data = new Object({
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
});
global.utils = require("./utils/func");
global.config = require('./config.json');
global.configModule = new Object();
global.moduleData = new Array();
global.language = new Object();
const langFile = (readFileSync(`${__dirname}/languages/${global.config.language || "en"}.lang`, { encoding: 'utf8' })).split(/\r?\n|\r/);
const langData = langFile.filter(item => item.indexOf('#') != 0 && item != '');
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
global.getText = function (...args) {
    const langText = global.language;    
    if (!langText.hasOwnProperty(args[0])) throw `${__filename} - Not found key language: ${args[0]}`;
    var text = langText[args[0]][args[1]];
    for (var i = args.length - 1; i > 0; i--) {
        const regEx = RegExp(`%${i}`, 'g');
        text = text.replace(regEx, args[i + 1]);
    }
    return text;
}
function onBot({ models }) {
    login({ appState: global.utils.parseCookies(fs.readFileSync('./cookie.txt', 'utf8'))}, async (loginError, api) => {
        if (loginError) return console.log(loginError);
        api.setOptions(global.config.FCAOption);
        writeFileSync('./utils/data/fbstate.json', JSON.stringify(api.getAppState(), null, 2));
        global.config.version = '3.0.0';
        global.client.timeStart = new Date().getTime();
        global.client.api = api;
        // Monkey-patch getUserInfo để an toàn hơn trước lỗi Invalid response format
        const originalGetUserInfo = api.getUserInfo.bind(api);
        api.getUserInfo = function patchedGetUserInfo(idOrIds, callback) {
          // Hỗ trợ cả callback và Promise
          if (typeof callback === 'function') {
            return originalGetUserInfo(idOrIds, (err, data) => {
              if (err) {
                logger(`getUserInfo lỗi: ${err?.message || err}`, 'warn');
                if (Array.isArray(idOrIds)) {
                  const empty = {};
                  for (const x of idOrIds) empty[String(x)] = {};
                  return callback(null, empty);
                }
                return callback(null, { [String(idOrIds)]: {} });
              }
              return callback(null, data || {});
            });
          }
          // Promise path
          return (async () => {
            try {
              const res = await originalGetUserInfo(idOrIds);
              return res || {};
            } catch (err) {
              logger(`getUserInfo lỗi: ${err?.message || err}`, 'warn');
              if (Array.isArray(idOrIds)) {
                const empty = {};
                for (const x of idOrIds) empty[String(x)] = {};
                return empty;
              }
              return { [String(idOrIds)]: {} };
            }
          })();
        };
        const userId = api.getCurrentUserID();
        let userName = null;
        try {
          const user = await api.getUserInfo([userId]);
          userName = user?.[userId]?.name || null;
        } catch (err) {
          logger(`Lấy tên user thất bại: ${err?.message || err}`, 'warn');
        }
        logger(`Đăng nhập thành công - ${userName || 'Unknown'} (${userId})`, '[ LOGIN ] >');
        if (process.env.QUIET_LOG !== '1') {
          console.log(require('chalk').yellow(" __  __ ___ ____      _    ___      ____   ___ _____  __     _______" + "\n" + 
            "|  \\/  |_ _|  _ \\    / \\  |_ _|    | __ ) / _ \\_   _| \\ \\   / /___ / " + "\n" +
            "| |\\/| || || |_) |  / _ \\  | |_____|  _ \\| | | || |____\\ \\ / /  |_ \\ " + "\n" +
            "| |  | || ||  _ <  / ___ \\ | |_____| |_) | |_| || |_____\\ V /  ___) |" + "\n" +
            "|_|  |_|___|_| \\_\\/_/   \\_\\___|    |____/ \\___/ |_|      \\_/  |____/ \n"));
        }
        
        // Khởi động Web Dashboard (chỉ khởi động một lần)
        if (!global.webServerStarted) {
            try {
                logger('🌐 Đang khởi động Web Dashboard...', '[ WEB ] >');
                const webPort = process.env.WEB_PORT || 3000;
                webServer.listen(webPort, () => {
                    logger(`🌐 Web Dashboard đang chạy tại http://localhost:${webPort}`, '[ WEB ] >');
                    global.webServerStarted = true;
                });
            } catch (error) {
                logger(`Lỗi khi khởi động Web Dashboard: ${error.message}`, '[ WEB ] >');
            }
        }
        (function () {
            const loadModules = (path, collection, disabledList, type) => {
              const items = readdirSync(path).filter(file => file.endsWith('.js') && !file.includes('example') && !disabledList.includes(file));
              let loadedCount = 0;   
              for (const file of items) {
                try {
                  const item = require(join(path, file));
                  const { config, run, onLoad, handleEvent } = item;
                  if (!config || !run || (type === 'commands' && !config.commandCategory)) {
                    throw new Error(`Lỗi định dạng trong ${type === 'commands' ? 'lệnh' : 'sự kiện'}: ${file}`);
                  }  
                  if (global.client[collection].has(config.name)) {
                    throw new Error(`Tên ${type === 'commands' ? 'lệnh' : 'sự kiện'} đã tồn tại: ${config.name}`);
                  }
                  if (config.envConfig) {
                    global.configModule[config.name] = global.configModule[config.name] || {};
                    global.config[config.name] = global.config[config.name] || {};  
                    for (const key in config.envConfig) {
                      global.configModule[config.name][key] = global.config[config.name][key] || config.envConfig[key] || '';
                      global.config[config.name][key] = global.configModule[config.name][key];
                    }
                  }
                  if (onLoad) onLoad({ api, models });
                  if (handleEvent) global.client.eventRegistered.push(config.name);
                  global.client[collection].set(config.name, item);
                  loadedCount++;
                } catch (error) {
                  console.error(`Lỗi khi tải ${type === 'commands' ? 'lệnh' : 'sự kiện'} ${file}:`, error);
                }
              }
              if (loadedCount === 0) {
                console.log(`Không tìm thấy ${type === 'commands'? 'lệnh' :'sự kiện'} nào trong thư mục ${path}`); 
              }
              return loadedCount;
            };
            const commandPath = join(global.client.mainPath, 'modules', 'commands');
            const eventPath = join(global.client.mainPath, 'modules', 'events');
            const loadedCommandsCount = loadModules(commandPath, 'commands', global.config.commandDisabled, 'commands');
            logger.loader(`Loaded ${loadedCommandsCount} commands`);    
            const loadedEventsCount = loadModules(eventPath, 'events', global.config.eventDisabled, 'events');
            logger.loader(`Loaded ${loadedEventsCount} events`);
        })();
        logger.loader(' Ping load source: ' + (Date.now() - global.client.timeStart) + 'ms');
        writeFileSync('./config.json', JSON.stringify(global.config, null, 4), 'utf8');
        const listener = require('./includes/listen')({ api, models });
        function listenerCallback(error, event) {
          // Bỏ qua sự kiện rỗng/không hợp lệ để tránh lỗi undefined.threadID
          if (!event || !event.type) return;
          if (error) {
            if (JSON.stringify(error).includes("601051028565049")) {
              const form = {
                av: api.getCurrentUserID(),
                fb_api_caller_class: "RelayModern",
                fb_api_req_friendly_name: "FBScrapingWarningMutation",
                variables: "{}",
                server_timestamps: "true",
                doc_id: "6339492849481770",
              };
              api.httpPost("https://www.facebook.com/api/graphql/", form, (e, i) => {
                const res = JSON.parse(i);
                if (e || res.errors) return logger("Lỗi không thể xóa cảnh cáo của facebook.", "error");
                if (res.data.fb_scraping_warning_clear.success) {
                  logger("Đã vượt cảnh cáo facebook thành công.", "[ SUCCESS ] >");
                  global.handleListen = api.listenMqtt(listenerCallback);
                  setTimeout(() => (mqttClient.end(), connect_mqtt()), 1000 * 60 * 60 * 1);
                  logger(global.getText('mirai', 'successConnectMQTT'), '[ MQTT ]');
                }
              });
            } else {
              return logger(global.getText("mirai", "handleListenError", JSON.stringify(error)), "error");
            }
          }
          if (["presence", "typ", "read_receipt"].some((data) => data === event?.type)) return;
          if (global.config.DeveloperMode) console.log(event);
          // Chỉ chuyển tiếp các event có threadID hợp lệ
          if (!event.threadID) return;
          return listener(event);
        }
        function connect_mqtt() {
          global.handleListen = api.listenMqtt(listenerCallback);
          setTimeout(() => (mqttClient.end(), connect_mqtt()), 1000 * 60 * 60 * 1);
          logger(global.getText('mirai', 'successConnectMQTT'), '[ MQTT ]');
        }
        connect_mqtt();
    });
}
(async() => {
    try {
        const { Sequelize, sequelize } = require("./includes/database");
        await sequelize.authenticate();
        const models = require('./includes/database/model')({ Sequelize, sequelize });
        logger(global.getText('mirai', 'successConnectDatabase'), '[ DATABASE ]');
        
        // Khởi động Web Dashboard
        try {
            logger('🌐 Đang khởi động Web Dashboard...', '[ WEB ] >');
            const webPort = process.env.WEB_PORT || 3000;
            webServer.listen(webPort, () => {
                logger(`🌐 Web Dashboard đang chạy tại http://localhost:${webPort}`, '[ WEB ] >');
                logger('🎛️ Sử dụng Web Dashboard để quản lý bot', '[ WEB ] >');
                logger('📱 Truy cập: http://localhost:3000/bot-management', '[ WEB ] >');
            });
        } catch (webError) {
            logger(`Lỗi khi khởi động Web Dashboard: ${webError.message}`, 'warn');
        }
        
        // Không tự động khởi động bot, để web quản lý
        // onBot({ models });
    } catch (error) { 
        console.log(error);
    }
})();

// Giữ process chạy
process.on('SIGINT', () => {
    console.log('\n🛑 Đang dừng server...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Đang dừng server...');
    process.exit(0);
});

process.on("unhandledRejection", (err, p) => {
    console.error('Unhandled Rejection at:', p, 'reason:', err);
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
});

// Giữ process chạy
setInterval(() => {
    // Keep alive
}, 1000);