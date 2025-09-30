# Mirai Bot Web Dashboard

Dashboard web để quản lý Mirai Bot V3 với giao diện thân thiện và đầy đủ tính năng.

## Tính Năng

### 🎛️ Dashboard Chính
- **Thống kê realtime**: Hiển thị trạng thái bot, số lượng người dùng, nhóm chat
- **Live logs**: Theo dõi logs bot theo thời gian thực
- **Biểu đồ thống kê**: Visualize dữ liệu với Chart.js
- **Quản lý lệnh**: Xem danh sách lệnh, trạng thái hoạt động

### 🤖 Quản Lý Bot
- **Điều khiển bot**: Restart, Stop bot từ web
- **Cấu hình cơ bản**: Thay đổi prefix, tên bot, ngôn ngữ
- **Quản lý admin**: Thêm/xóa admin bot
- **Quản lý cookie**: Upload, download, cập nhật cookie.txt
- **Quản lý config**: Upload, download file config.json
- **Thông tin hệ thống**: PID, memory usage, platform

### 👥 Quản Lý Người Dùng
- **Danh sách user**: Xem tất cả người dùng đã tương tác
- **Quản lý ban**: Ban/unban user, xem lý do ban
- **Tìm kiếm user**: Tìm kiếm theo ID hoặc tên

### 💬 Quản Lý Nhóm
- **Danh sách nhóm**: Xem tất cả nhóm bot tham gia
- **Gửi thông báo**: Gửi tin nhắn đến nhóm cụ thể
- **Quản lý thuê bot**: Thiết lập thời gian thuê, kích hoạt key
- **Thống kê nhóm**: Số thành viên, trạng thái thuê

### 🔑 Quản Lý Key
- **Tạo key**: Tạo key thuê bot với thời gian tùy chỉnh
- **Kích hoạt key**: Kích hoạt key cho nhóm cụ thể
- **Quản lý key**: Xem danh sách key đã tạo

## Cài Đặt

### 1. Cài đặt dependencies
```bash
npm install
```

### 2. Khởi động web server
```bash
# Development
npm run web

# Production
npm run web:prod
```

### 3. Truy cập dashboard
Mở trình duyệt và truy cập: `http://localhost:3000`

## API Endpoints

### Bot Management
- `POST /api/bot/restart` - Khởi động lại bot
- `POST /api/bot/stop` - Dừng bot
- `GET /api/bot/status` - Trạng thái bot
- `GET /api/bot/config` - Lấy cấu hình bot
- `POST /api/bot/config` - Cập nhật cấu hình

### Cookie Management
- `GET /api/bot/cookie` - Kiểm tra cookie
- `POST /api/bot/cookie` - Cập nhật cookie

### Admin Management
- `POST /api/bot/admin/add` - Thêm admin
- `POST /api/bot/admin/remove` - Xóa admin

### File Management
- `POST /api/bot/upload-config` - Upload file cấu hình
- `GET /api/bot/download/:fileType` - Download file
- `GET /api/bot/file-info/:fileType` - Thông tin file

### User Management
- `GET /api/users` - Danh sách user
- `GET /api/user/:id` - Thông tin user
- `POST /api/ban` - Ban user
- `POST /api/unban` - Unban user

### Group Management
- `GET /api/group/notify` - Gửi thông báo nhóm
- `POST /api/group/rent/set` - Thiết lập thuê bot
- `POST /api/group/rent/clear` - Xóa thuê bot
- `POST /api/group/rent/extend` - Gia hạn thuê bot
- `POST /api/group/rent/activateKey` - Kích hoạt key

### Key Management
- `POST /api/keys/create` - Tạo key mới

## Cấu Trúc Thư Mục

```
web/
├── public/          # Static files
│   ├── css/        # Stylesheets
│   └── js/         # JavaScript files
├── routes/         # API routes
├── utils/          # Utility functions
├── views/          # EJS templates
├── server.js       # Main server file
└── README.md       # Documentation
```

## Bảo Mật

- **File upload**: Giới hạn loại file và kích thước
- **Backup tự động**: Tự động backup file trước khi cập nhật
- **Validation**: Kiểm tra dữ liệu đầu vào
- **Error handling**: Xử lý lỗi an toàn

## Tính Năng Nâng Cao

### Real-time Updates
- Auto refresh status mỗi 30 giây
- Live logs streaming
- Real-time memory usage

### File Management
- Upload/download cookie và config
- Backup tự động
- Preview file content

### User Experience
- Responsive design
- Loading states
- Error notifications
- Confirmation dialogs

## Troubleshooting

### Lỗi thường gặp

1. **Port đã được sử dụng**
   ```bash
   # Thay đổi port trong server.js
   const port = process.env.PORT || 3001;
   ```

2. **Multer upload error**
   ```bash
   # Đảm bảo thư mục uploads tồn tại
   mkdir uploads
   ```

3. **Database connection error**
   - Kiểm tra file config.json
   - Đảm bảo database đã được khởi tạo

### Logs
- Web server logs: Console output
- Bot logs: Hiển thị trong dashboard
- Error logs: Browser console

## Đóng Góp

1. Fork repository
2. Tạo feature branch
3. Commit changes
4. Push to branch
5. Tạo Pull Request

## License

MIT License - Xem file LICENSE để biết thêm chi tiết.