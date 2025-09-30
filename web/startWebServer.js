const express = require('express');
const path = require('path');
const expressLayouts = require('express-ejs-layouts');
const app = express();
const port = process.env.WEB_PORT || 3000;

// Cấu hình EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Sử dụng express-ejs-layouts
app.use(expressLayouts);
app.set('layout', 'layout');

// Phục vụ file tĩnh
app.use(express.static(path.join(__dirname, 'public')));

// Middleware để parse JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Import routes
const dashboardRoutes = require('./routes/dashboard');

// Sử dụng routes
app.use('/', dashboardRoutes);

// Route mặc định
app.get('/', (req, res) => {
    res.redirect('/dashboard');
});

// 404 handler
app.use((req, res) => {
    res.status(404).render('404', { title: 'Trang không tìm thấy' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', { 
        title: 'Lỗi Server',
        error: err.message 
    });
});

// Khởi động server
const server = app.listen(port, () => {
    console.log(`🌐 Web Dashboard đang chạy tại http://localhost:${port}`);
    console.log(`📊 Truy cập dashboard tại: http://localhost:${port}/dashboard`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('🛑 Đang tắt Web Dashboard...');
    server.close(() => {
        console.log('✅ Web Dashboard đã tắt');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('🛑 Đang tắt Web Dashboard...');
    server.close(() => {
        console.log('✅ Web Dashboard đã tắt');
        process.exit(0);
    });
});

// Export function để khởi động web server
function startWebServer() {
    return { app, server };
}

module.exports = { startWebServer };
