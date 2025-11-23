// Dashboard JavaScript for SMKN 4 BOGOR
const API_BASE_URL = 'http://127.0.0.1:8000/api';
let API_TOKEN = localStorage.getItem('auth_token');
let uploadChart = null;
let galleryData = [];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadDashboardData();
    initializeChart();
    initializeFilters();
});

// Check authentication
function checkAuth() {
    const token = localStorage.getItem('auth_token');
    const userData = localStorage.getItem('user_data');
    
    if (!token || !userData) {
        window.location.href = 'login.html';
        return;
    }
    
    try {
        const currentUser = JSON.parse(userData);
        
        if (!currentUser.is_admin) {
            alert('Access denied. Admin privileges required.');
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_data');
            window.location.href = 'login.html';
            return;
        }
        
        // Update admin name displays
        const adminName = currentUser.name || 'Admin';
        document.getElementById('adminName').textContent = adminName;
        document.getElementById('adminNameBanner').textContent = adminName;
        
        // Add logout button
        addLogoutButton();
        
    } catch (error) {
        console.error('Auth error:', error);
        window.location.href = 'login.html';
    }
}

// Add logout button
function addLogoutButton() {
    const navContainer = document.querySelector('.nav-container');
    
    if (document.getElementById('logoutBtn')) {
        return;
    }
    
    const logoutBtn = document.createElement('button');
    logoutBtn.id = 'logoutBtn';
    logoutBtn.className = 'btn btn-danger';
    logoutBtn.innerHTML = '🚪 Logout';
    logoutBtn.onclick = logout;
    logoutBtn.style.cssText = `
        margin-left: 20px;
        padding: 0.5rem 1.5rem;
        background: #dc3545;
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-weight: 600;
        transition: all 0.3s ease;
    `;
    
    navContainer.appendChild(logoutBtn);
}

// Logout function
async function logout() {
    if (confirm('Apakah Anda yakin ingin logout?')) {
        try {
            const response = await fetch(`${API_BASE_URL}/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            });
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_data');
            window.location.href = '../index.html';
        }
    }
}

// Load dashboard data
async function loadDashboardData() {
    try {
        const response = await fetch(`${API_BASE_URL}/gallery`, {
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch gallery data');
        }

        const data = await response.json();
        galleryData = data.data || data;
        
        // Update stats
        updateStats(galleryData);
        
        // Update category distribution
        updateCategoryDistribution(galleryData);
        
        // Update chart data
        updateChartData(galleryData);
        
        // Load recent activities from actual data
        loadRecentActivities(galleryData);
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showEmptyState();
    }
}

// Show empty state
function showEmptyState() {
    updateStats([]);
    updateCategoryDistribution([]);
    loadRecentActivities([]);
}

// Update statistics
function updateStats(data) {
    const total = data.length;
    const published = data.filter(item => item.status === 'published').length;
    const draft = data.filter(item => item.status === 'draft').length;
    const categories = [...new Set(data.map(item => item.category))].length;

    // Animate counter
    animateCounter('totalPhotos', total);
    animateCounter('publishedPhotos', published);
    animateCounter('draftPhotos', draft);
    animateCounter('totalCategories', categories);
}

// Animate counter
function animateCounter(elementId, target) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    const duration = 1000;
    const start = 0;
    const increment = target / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current);
        }
    }, 16);
}

// Update category distribution
function updateCategoryDistribution(data) {
    const categories = {
        'pembelajaran': { icon: '📚', label: 'Pembelajaran', count: 0 },
        'ekstrakurikuler': { icon: '🎯', label: 'Ekstrakurikuler', count: 0 },
        'prestasi': { icon: '🏆', label: 'Prestasi', count: 0 },
        'fasilitas': { icon: '🏢', label: 'Fasilitas', count: 0 },
        'kegiatan': { icon: '🎉', label: 'Kegiatan', count: 0 }
    };
    
    data.forEach(item => {
        if (categories[item.category]) {
            categories[item.category].count++;
        }
    });
    
    const total = data.length;
    const categoryList = document.getElementById('categoryList');
    
    if (categoryList) {
        categoryList.innerHTML = Object.entries(categories).map(([key, cat]) => {
            const percentage = total > 0 ? Math.round((cat.count / total) * 100) : 0;
            return `
                <li class="category-item">
                    <div class="category-info">
                        <div class="category-icon">${cat.icon}</div>
                        <div class="category-details">
                            <h4>${cat.label}</h4>
                            <span class="category-count">${cat.count} items</span>
                        </div>
                    </div>
                    <div class="category-progress">
                        <svg width="60" height="60">
                            <circle cx="30" cy="30" r="25" fill="none" stroke="#f0f0f0" stroke-width="5"/>
                            <circle class="progress-circle" cx="30" cy="30" r="25" fill="none" stroke="#ffd700" stroke-width="5"
                                stroke-dasharray="${2 * Math.PI * 25}" 
                                stroke-dashoffset="${2 * Math.PI * 25 * (1 - percentage / 100)}"
                                stroke-linecap="round"/>
                        </svg>
                        <span class="progress-text">${percentage}%</span>
                    </div>
                </li>
            `;
        }).join('');
    }
}

// Initialize chart
function initializeChart() {
    const ctx = document.getElementById('uploadChart');
    if (!ctx) return;
    
    uploadChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
            datasets: [{
                label: 'Uploads',
                data: [0, 0, 0, 0, 0, 0, 0],
                borderColor: '#ffd700',
                backgroundColor: 'rgba(255, 215, 0, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#ffd700',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#000',
                    titleColor: '#ffd700',
                    bodyColor: '#fff',
                    padding: 12,
                    borderColor: '#ffd700',
                    borderWidth: 1,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return context.parsed.y + ' uploads';
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: '#f0f0f0',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#666',
                        font: {
                            size: 12
                        },
                        stepSize: 1
                    }
                },
                x: {
                    grid: {
                        display: false,
                        drawBorder: false
                    },
                    ticks: {
                        color: '#666',
                        font: {
                            size: 12
                        }
                    }
                }
            }
        }
    });
}

// Update chart data
function updateChartData(data) {
    if (!uploadChart) return;
    
    // Group by date (last 7 days)
    const last7Days = [];
    const today = new Date();
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dayName = dayNames[date.getDay()];
        last7Days.push({
            date: date.toISOString().split('T')[0],
            label: dayName,
            count: 0
        });
    }
    
    // Count items per day
    data.forEach(item => {
        const itemDate = new Date(item.date || item.created_at).toISOString().split('T')[0];
        const dayIndex = last7Days.findIndex(d => d.date === itemDate);
        if (dayIndex !== -1) {
            last7Days[dayIndex].count++;
        }
    });
    
    // Update chart
    uploadChart.data.labels = last7Days.map(d => d.label);
    uploadChart.data.datasets[0].data = last7Days.map(d => d.count);
    uploadChart.update();
}

// Initialize filters
function initializeFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    filterButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            filterButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            const period = this.dataset.period;
            updateChartPeriod(period);
        });
    });
}

// Update chart period
function updateChartPeriod(period) {
    if (!uploadChart || !galleryData || galleryData.length === 0) return;
    
    let labels = [];
    let data = [];
    const today = new Date();
    
    if (period === 'week') {
        // Last 7 days
        const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            labels.push(dayNames[date.getDay()]);
            
            const dateStr = date.toISOString().split('T')[0];
            const count = galleryData.filter(item => {
                const itemDate = new Date(item.date || item.created_at).toISOString().split('T')[0];
                return itemDate === dateStr;
            }).length;
            data.push(count);
        }
    } else if (period === 'month') {
        // Last 4 weeks
        for (let i = 3; i >= 0; i--) {
            labels.push(`Week ${4 - i}`);
            
            const weekStart = new Date(today);
            weekStart.setDate(weekStart.getDate() - (i * 7 + 6));
            const weekEnd = new Date(today);
            weekEnd.setDate(weekEnd.getDate() - (i * 7));
            
            const count = galleryData.filter(item => {
                const itemDate = new Date(item.date || item.created_at);
                return itemDate >= weekStart && itemDate <= weekEnd;
            }).length;
            data.push(count);
        }
    } else if (period === 'year') {
        // Last 12 months
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        for (let i = 11; i >= 0; i--) {
            const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
            labels.push(monthNames[date.getMonth()]);
            
            const count = galleryData.filter(item => {
                const itemDate = new Date(item.date || item.created_at);
                return itemDate.getMonth() === date.getMonth() && 
                       itemDate.getFullYear() === date.getFullYear();
            }).length;
            data.push(count);
        }
    }
    
    uploadChart.data.labels = labels;
    uploadChart.data.datasets[0].data = data;
    uploadChart.update();
}

// Load recent activities
function loadRecentActivities(data) {
    const activityList = document.getElementById('activityList');
    if (!activityList) return;
    
    if (!data || data.length === 0) {
        activityList.innerHTML = `
            <li class="activity-item">
                <div class="activity-icon">📷</div>
                <div class="activity-content">
                    <h4>Belum ada aktivitas</h4>
                    <p>Mulai tambahkan item gallery untuk melihat aktivitas</p>
                    <span class="activity-time">-</span>
                </div>
            </li>
        `;
        return;
    }
    
    // Sort by created_at (newest first) and take last 10
    const sortedData = [...data].sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
    }).slice(0, 10);
    
    // Helper function to format time ago
    function getTimeAgo(dateString) {
        const now = new Date();
        const past = new Date(dateString);
        const diffMs = now - past;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return 'Baru saja';
        if (diffMins < 60) return `${diffMins} menit yang lalu`;
        if (diffHours < 24) return `${diffHours} jam yang lalu`;
        if (diffDays < 7) return `${diffDays} hari yang lalu`;
        return past.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    
    // Get category icon
    function getCategoryIcon(category) {
        const icons = {
            'pembelajaran': '📚',
            'ekstrakurikuler': '🎯',
            'prestasi': '🏆',
            'fasilitas': '🏢',
            'kegiatan': '🎉'
        };
        return icons[category] || '📸';
    }
    
    activityList.innerHTML = sortedData.map(item => {
        const isPublished = item.status === 'published';
        const icon = isPublished ? '✅' : '📝';
        const actionText = isPublished ? 'Item dipublish' : 'Draft dibuat';
        
        return `
            <li class="activity-item">
                <div class="activity-icon">${icon}</div>
                <div class="activity-content">
                    <h4>${actionText}</h4>
                    <p>${getCategoryIcon(item.category)} ${item.title}</p>
                    <span class="activity-time">${getTimeAgo(item.created_at)}</span>
                </div>
            </li>
        `;
    }).join('');
}
// Function untuk redirect ke gallery
function goToGallery(event) {
    event.preventDefault();
    
    // Tampilkan konfirmasi
    if (confirm('Ingin melihat halaman gallery publik?')) {
        // Redirect ke gallery.html
        window.location.href = '../Gallery/gallery.html';
        
        // Atau buka di tab baru
        // window.open('../gallery.html', '_blank');
    }
}