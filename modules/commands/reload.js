module.exports = {
    config: {
        name: "reload",
        version: "1.0.0",
        author: "DongDev",
        cooldowns: 5,
        role: 2,
        shortDescription: {
            vi: "Reload modules bot",
            en: "Reload bot modules"
        },
        longDescription: {
            vi: "Reload lại các modules của bot (commands, events, config) mà không cần restart toàn bộ",
            en: "Reload bot modules (commands, events, config) without full restart"
        },
        category: "admin",
        guide: {
            vi: "{pn} [commands|events|config|all]",
            en: "{pn} [commands|events|config|all]"
        }
    },
    
    onStart: async function({ message, args, event }) {
        const type = args[0] || 'all';
        const validTypes = ['commands', 'events', 'config', 'all'];
        
        if (!validTypes.includes(type)) {
            return message.reply(`❌ Loại reload không hợp lệ!\nCác loại có sẵn: ${validTypes.join(', ')}`);
        }
        
        try {
            message.reply(`🔄 Đang reload ${type}...`);
            
            if (type === 'all' || type === 'config') {
                // Reload config
                delete require.cache[require.resolve('../../config.json')];
                global.config = require('../../config.json');
                
                // Reload language
                const { readFileSync } = require('fs-extra');
                const langFile = readFileSync(`${process.cwd()}/languages/${global.config.language || "en"}.lang`, { encoding: 'utf8' }).split(/\r?\n|\r/);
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
                const commandPath = join(process.cwd(), 'modules/commands');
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
                const eventPath = join(process.cwd(), 'modules/events');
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
            
            const typeNames = {
                'commands': 'lệnh',
                'events': 'sự kiện',
                'config': 'cấu hình',
                'all': 'tất cả modules'
            };
            
            message.reply(`✅ Đã reload ${typeNames[type]} thành công!`);
            
        } catch (error) {
            console.error('Lỗi khi reload:', error);
            message.reply(`❌ Lỗi khi reload: ${error.message}`);
        }
    }
};
