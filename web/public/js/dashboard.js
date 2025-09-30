// Dashboard JavaScript cho Mirai Bot

document.addEventListener('DOMContentLoaded', function() {
    // Khởi tạo dashboard
    initializeDashboard();
    
    // Cập nhật dữ liệu mỗi 30 giây
    setInterval(updateStats, 30000);
    
    // Khởi tạo biểu đồ
    initializeCharts();

    // Live logs
    startLiveLogs();
});

// Khởi tạo dashboard
function initializeDashboard() {
    console.log('🚀 Khởi tạo Mirai Bot Dashboard');
    
    // Thêm hiệu ứng loading cho các nút
    addLoadingEffects();
    
    // Khởi tạo tooltips
    initializeTooltips();
}

// Cập nhật thống kê
async function updateStats() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();
        
        if (data.success) {
            updateStatsDisplay(data.data);
        }
    } catch (error) {
        console.error('Lỗi khi cập nhật thống kê:', error);
    }
}

// Cập nhật hiển thị thống kê
function updateStatsDisplay(stats) {
    // Cập nhật thời gian hiện tại
    const timeElement = document.querySelector('.text-muted i.fa-clock').parentElement;
    if (timeElement) {
        timeElement.innerHTML = `<i class="fas fa-clock me-1"></i>${new Date().toLocaleString('vi-VN')}`;
    }
    
    // Cập nhật uptime
    const uptimeElement = document.querySelector('.text-primary.mb-3');
    if (uptimeElement && stats.uptime) {
        uptimeElement.innerHTML = `<i class="fas fa-stopwatch me-2"></i>${stats.uptime}`;
    }
    
    // Cập nhật memory usage
    if (stats && stats.memoryUsage) {
        updateMemoryUsage(stats.memoryUsage);
    }
}

// Cập nhật hiển thị sử dụng bộ nhớ
function updateMemoryUsage(memoryUsage) {
    const rssElement = document.querySelector('.progress-bar');
    const heapElement = document.querySelector('.progress-bar.bg-warning');
    const externalElement = document.querySelector('.progress-bar.bg-info');
    
    if (rssElement) {
        const rssMB = Math.round(memoryUsage.rss / 1024 / 1024);
        const rssPercent = Math.min((rssMB / 100) * 100, 100);
        rssElement.style.width = `${rssPercent}%`;
        const label = rssElement.parentElement?.previousElementSibling?.querySelector?.('span:last-child');
        if (label) label.textContent = `${rssMB} MB`;
    }
    
    if (heapElement) {
        const heapMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
        const heapPercent = Math.min((heapMB / 50) * 100, 100);
        heapElement.style.width = `${heapPercent}%`;
        const label2 = heapElement.parentElement?.previousElementSibling?.querySelector?.('span:last-child');
        if (label2) label2.textContent = `${heapMB} MB`;
    }
    
    if (externalElement) {
        const externalMB = Math.round(memoryUsage.external / 1024 / 1024);
        const externalPercent = Math.min((externalMB / 20) * 100, 100);
        externalElement.style.width = `${externalPercent}%`;
        const label3 = externalElement.parentElement?.previousElementSibling?.querySelector?.('span:last-child');
        if (label3) label3.textContent = `${externalMB} MB`;
    }
}

// Lọc lệnh
function filterCommands(filter) {
    const table = document.getElementById('commandsTable');
    const rows = table.querySelectorAll('tbody tr');
    
    rows.forEach(row => {
        const status = row.getAttribute('data-status');
        
        switch (filter) {
            case 'all':
                row.style.display = '';
                break;
            case 'active':
                row.style.display = status === 'active' ? '' : 'none';
                break;
            case 'disabled':
                row.style.display = status === 'disabled' ? '' : 'none';
                break;
        }
    });
    
    // Cập nhật trạng thái nút
    document.querySelectorAll('.btn-group .btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
}

// Khởi tạo biểu đồ
function initializeCharts() {
    // Lấy dữ liệu từ server
    fetch('/api/stats')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                createUserStatsChart(data.data);
            }
        })
        .catch(error => {
            console.error('Lỗi khi tải dữ liệu cho biểu đồ:', error);
        });
}

// Tạo biểu đồ thống kê người dùng
function createUserStatsChart(stats) {
    const ctx = document.getElementById('userStatsChart');
    if (!ctx) return;
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Tổng người dùng', 'Người dùng bị cấm', 'Nhóm chat', 'Nhóm bị cấm'],
            datasets: [{
                data: [
                    stats.totalUsers,
                    stats.bannedUsers,
                    stats.totalThreads,
                    stats.bannedThreads
                ],
                backgroundColor: [
                    '#198754',
                    '#dc3545',
                    '#0d6efd',
                    '#6c757d'
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed;
                        }
                    }
                }
            }
        }
    });
}

// Thêm hiệu ứng loading
function addLoadingEffects() {
    // Thêm loading cho các nút
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('click', function() {
            if (!this.classList.contains('btn-group')) {
                this.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang xử lý...';
                this.disabled = true;
                
                setTimeout(() => {
                    this.innerHTML = this.innerHTML.replace('<span class="spinner-border spinner-border-sm me-2"></span>Đang xử lý...', 'Hoàn thành');
                    setTimeout(() => {
                        this.disabled = false;
                        this.innerHTML = this.innerHTML.replace('Hoàn thành', this.getAttribute('data-original-text') || 'Nút');
                    }, 1000);
                }, 1000);
            }
        });
    });
}

// Khởi tạo tooltips
function initializeTooltips() {
    // Bootstrap tooltips sẽ được khởi tạo tự động
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

// Hàm tiện ích
const utils = {
    // Format số
    formatNumber: (num) => {
        return new Intl.NumberFormat('vi-VN').format(num);
    },
    
    // Format thời gian
    formatTime: (timestamp) => {
        return new Date(timestamp).toLocaleString('vi-VN');
    },
    
    // Format dung lượng
    formatBytes: (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
};

// Export cho sử dụng global
window.dashboardUtils = utils;

// Live logs
async function fetchLogs() {
    try {
        const res = await fetch('/api/logs');
        const json = await res.json();
        const cont = document.getElementById('liveLogs');
        if (!cont) return;
        if (json.success && Array.isArray(json.data)) {
            cont.innerHTML = json.data.map(l => `<div><code>[${l.time}]</code> <strong>${(l.level||'INFO')}</strong>: ${escapeHtml(l.message||'')}</div>`).join('');
            cont.scrollTop = cont.scrollHeight;
        }
    } catch {}
}

function startLiveLogs(){
    fetchLogs();
    setInterval(fetchLogs, 2000);
}

function escapeHtml(s){
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
}
