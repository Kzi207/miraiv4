# Mirai Bot V3 - Facebook Messenger Bot

Bot Facebook Messenger với Web Dashboard quản lý đầy đủ tính năng.

## 🚀 Cài Đặt & Chạy

### 1. Cài đặt dependencies
```bash
npm install
```

### 2. Cấu hình bot
1. Copy file `cookie.txt` vào thư mục gốc
2. Chỉnh sửa `config.json` theo nhu cầu
3. Đặt ID admin vào `ADMINBOT` trong config

### 3. Chạy hệ thống
```bash
# Chạy web dashboard (quản lý toàn bộ bot)
npm start

# Web dashboard sẽ luôn chạy và quản lý bot
# Bot được khởi động/dừng qua web interface
```

## 🌐 Web Dashboard

Sau khi chạy `npm start`, truy cập:
- **Dashboard**: http://localhost:3000
- **Quản lý Bot**: http://localhost:3000/bot-management

### Tính năng Web Dashboard:

#### 🎛️ **Điều Khiển Bot**
- ✅ **Start/Stop/Restart bot** - Quản lý toàn bộ lifecycle của bot
- ✅ **Reload modules** - Reload commands/events/config (không cần restart)
- ✅ **Xem trạng thái realtime** - Bot status, memory usage, uptime
- ✅ **Quản lý từ xa** - Web luôn chạy, bot được điều khiển qua web

#### 🔧 **Quản Lý Cấu Hình**
- ✅ Thay đổi prefix bot
- ✅ Thay đổi tên bot
- ✅ Chuyển đổi ngôn ngữ
- ✅ Bật/tắt Developer Mode

#### 👥 **Quản Lý Admin**
- ✅ Thêm/xóa admin
- ✅ Xem danh sách admin

#### 🍪 **Quản Lý Cookie**
- ✅ Thay đổi cookie (thay thế hoàn toàn)
- ✅ Kiểm tra trạng thái cookie
- ✅ Tải cookie về máy
- ✅ Tự động restart bot sau khi thay cookie
- ✅ Backup cookie an toàn
- ✅ Restore cookie từ backup

#### 📁 **Quản Lý File**
- ✅ Upload/download config.json
- ✅ Backup tự động
- ✅ Preview nội dung file

#### 📊 **Monitoring**
- ✅ Live logs
- ✅ Thống kê realtime
- ✅ Biểu đồ sử dụng
- ✅ System information

## 📱 Bot Features

### Lệnh Cơ Bản
- `!help` - Xem danh sách lệnh
- `!info` - Thông tin bot
- `!ping` - Kiểm tra bot

### Lệnh Admin
- `!admin` - Quản lý admin
- `!ban` - Cấm user
- `!unban` - Bỏ cấm user
- `!rs` - Khởi động lại bot
- `!reload [type]` - Reload modules (commands/events/config/all)

### Lệnh Cookie
- `!cookie [cookie_content]` - Thay cookie và tự động restart bot
- `!backupcookie` - Backup cookie hiện tại
- `!restorecookie` - Khôi phục cookie từ backup

### Lệnh Game
- `!game` - Chơi game
- `!rank` - Xem bảng xếp hạng

## 🔧 Cấu Hình

### File `config.json`
```json
{
    "PREFIX": "!",
    "BOTNAME": "Mirai Bot",
    "ADMINBOT": ["your_facebook_id"],
    "language": "vi",
    "DeveloperMode": false
}
```

### Environment Variables
```bash
WEB_PORT=3000        # Port web dashboard
QUIET_LOG=1         # Tắt ASCII art
```

## 📁 Cấu Trúc Project

```
Mirai-Bot-V3/
├── modules/commands/    # Lệnh bot
├── modules/events/      # Sự kiện bot
├── web/                # Web dashboard
│   ├── routes/         # API routes
│   ├── views/          # Templates
│   └── public/         # Static files
├── utils/              # Utilities
├── config.json         # Cấu hình bot
├── cookie.txt          # Facebook cookie
└── mirai.js            # File chính bot
```

## 🛠️ Development

### Thêm lệnh mới
1. Tạo file trong `modules/commands/`
2. Export `config` và `run` function
3. Restart bot

### Thêm API mới
1. Tạo route trong `web/routes/dashboard.js`
2. Tạo view trong `web/views/`
3. Restart web server

## 🔒 Bảo Mật

- ✅ Backup tự động trước khi cập nhật
- ✅ Validation dữ liệu đầu vào
- ✅ Giới hạn kích thước file upload
- ✅ Chỉ cho phép file types an toàn

## 📞 Hỗ Trợ

- **GitHub**: [DongDev-VN/Mirai-Bot-V3](https://github.com/DongDev-VN/Mirai-Bot-V3)
- **Issues**: Tạo issue trên GitHub
- **Discord**: [Server Discord](https://discord.gg/your-server)

## 📄 License

MIT License - Xem file LICENSE để biết thêm chi tiết.

---

**Made with ❤️ by DongDev**