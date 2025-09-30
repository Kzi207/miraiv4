module.exports = {
    config: {
        name: "rs",
        version: "1.0.0",
        author: "DongDev",
        cooldowns: 5,
        role: 2,
        shortDescription: {
            vi: "Khởi động lại bot",
            en: "Restart bot"
        },
        longDescription: {
            vi: "Khởi động lại bot hoàn toàn",
            en: "Restart bot completely"
        },
        category: "admin",
        guide: {
            vi: "{pn}",
            en: "{pn}"
        }
    },
    
    onStart: async function({ message, event }) {
        try {
            await message.reply("🔄 Bot đang được khởi động lại...");
            
            // Restart bot bằng cách exit process
            setTimeout(() => {
                process.exit(0);
            }, 2000);
            
        } catch (error) {
            console.error('Lỗi khi restart bot:', error);
            message.reply("❌ Lỗi khi khởi động lại bot!");
        }
    }
};