// File test để chạy web dashboard độc lập
const { startWebServer } = require('./startWebServer');

// Mock global data để test
global.client = {
    commands: new Map([
        ['help', {
            config: {
                name: 'help',
                commandCategory: 'Thông tin',
                description: 'Hiển thị danh sách lệnh',
                usage: '!help [lệnh]',
                aliases: ['h', 'commands'],
                cooldown: 5,
                permissions: []
            },
            run: function() {}
        }],
        ['ping', {
            config: {
                name: 'ping',
                commandCategory: 'Tiện ích',
                description: 'Kiểm tra độ trễ bot',
                usage: '!ping',
                aliases: ['pong'],
                cooldown: 3,
                permissions: []
            },
            run: function() {}
        }]
    ]),
    timeStart: Date.now() - 86400000, // 1 ngày trước
    api: { getCurrentUserID: () => '123456789' }
};

global.data = {
    allUserID: ['user1', 'user2', 'user3'],
    allThreadID: ['thread1', 'thread2'],
    userBanned: new Set(['banned1']),
    threadBanned: new Set(['bannedThread1'])
};

global.config = {
    PREFIX: '!',
    language: 'vi',
    DeveloperMode: false,
    commandDisabled: []
};

console.log('🧪 Đang khởi động Web Dashboard test...');
console.log('📊 Truy cập: http://localhost:3000/dashboard');

startWebServer();

