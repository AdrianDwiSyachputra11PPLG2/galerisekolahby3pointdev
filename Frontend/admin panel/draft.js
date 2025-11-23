// Draft Panel JavaScript
const API_BASE_URL = 'http://127.0.0.1:8000/api';
let API_TOKEN = localStorage.getItem('auth_token');

let draftData = [];
let selectedItems = [];

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadDraftData();
    initializeSearch();
    initializeSelectAll();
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
        
        addLogoutButton();
        
    } catch (error) {
        console.error('Auth error:', error);
        window.location.href = 'login.html';
    }
}

// Add logout button
function addLogoutButton() {
    const navContainer = document.querySelector('.nav-container');
    
    if (document.getElementById('logoutBtn')) return;
    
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
    `;
    
    navContainer.appendChild(logoutBtn);
}

// Logout
async function logout() {
    if (confirm('Apakah Anda yakin ingin logout?')) {
        try {
            await fetch(`${API_BASE_URL}/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Accept': 'application/json'
                }
            });
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_data');
            setTimeout(() => {
                window.location.href = '../index.html';
            }, 1000);
        }
    }
}

// Load draft data
async function loadDraftData() {
    showLoading(true);
    
    try {
        const response = await fetch(`${API_BASE_URL}/gallery`, {
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
                'Accept': 'application/json'
            }
        });

        if (!response.ok) throw new Error('Failed to fetch data');

        const data = await response.json();
        const allData = data.data || data;
        
        // Filter hanya yang draft
        draftData = allData.filter(item => item.status === 'draft');
        
        renderDraftTable(draftData);
        updateStats(allData);
        
    } catch (error) {
        console.error('Error loading draft:', error);
        showAlert('Gagal memuat data draft', 'danger');
    } finally {
        showLoading(false);
    }
}

// Render draft table
function renderDraftTable(data) {
    const tbody = document.getElementById('draftTableBody');
    const emptyState = document.getElementById('emptyState');
    
    if (!data || data.length === 0) {
        tbody.innerHTML = '';
        emptyState.style.display = 'block';
        document.getElementById('publishBtn').style.display = 'none';
        return;
    }
    
    emptyState.style.display = 'none';
    
    tbody.innerHTML = data.map(item => `
        <tr data-id="${item.id}">
            <td>
                <input type="checkbox" class="item-checkbox" value="${item.id}" onchange="updateSelection()">
            </td>
            <td>
                <div class="table-img" style="background-image: url('${item.image_url}'); background-size: cover; background-position: center;">
                    ${!item.image_url ? 'IMG' : ''}
                </div>
            </td>
            <td><strong>${item.title}</strong></td>
            <td><span class="category-tag">${getCategoryLabel(item.category)}</span></td>
            <td>${formatDate(item.date || item.created_at)}</td>
            <td>
                <button class="btn btn-success" onclick="publishItem(${item.id})" style="padding: 0.5rem 1rem; margin-right: 0.5rem;">
                    📢 Publish
                </button>
                <button class="btn btn-info" onclick="editItem(${item.id})" style="padding: 0.5rem 1rem; margin-right: 0.5rem;">
                    ✏️ Edit
                </button>
                <button class="btn btn-danger" onclick="deleteItem(${item.id})" style="padding: 0.5rem 1rem;">
                    🗑️ Delete
                </button>
            </td>
        </tr>
    `).join('');
}

// Update stats
function updateStats(allData) {
    const draft = allData.filter(item => item.status === 'draft').length;
    const published = allData.filter(item => item.status === 'published').length;
    
    document.getElementById('draftCount').textContent = draft;
    document.getElementById('publishedCount').textContent = published;
    document.getElementById('totalCount').textContent = allData.length;
}

// Get category label
function getCategoryLabel(category) {
    const labels = {
        'pembelajaran': '📚 Pembelajaran',
        'ekstrakurikuler': '🎯 Ekstrakurikuler',
        'prestasi': '🏆 Prestasi',
        'fasilitas': '🏢 Fasilitas',
        'kegiatan': '🎉 Kegiatan'
    };
    return labels[category] || category;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

// Initialize select all
function initializeSelectAll() {
    const selectAll = document.getElementById('selectAll');
    
    selectAll.addEventListener('change', function() {
        const checkboxes = document.querySelectorAll('.item-checkbox');
        checkboxes.forEach(cb => {
            cb.checked = this.checked;
        });
        updateSelection();
    });
}

// Update selection
function updateSelection() {
    selectedItems = Array.from(document.querySelectorAll('.item-checkbox:checked'))
        .map(cb => parseInt(cb.value));
    
    const publishBtn = document.getElementById('publishBtn');
    publishBtn.style.display = selectedItems.length > 0 ? 'inline-block' : 'none';
}

// Publish single item
async function publishItem(itemId) {
    if (!confirm('Publish item ini?')) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/gallery/${itemId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: 'published'
            })
        });

        if (!response.ok) throw new Error('Failed to publish');

        showAlert('Item berhasil dipublish!', 'success');
        await loadDraftData();
        
    } catch (error) {
        console.error('Error publishing:', error);
        showAlert('Gagal publish item', 'danger');
    }
}

// Publish selected items
async function publishSelected() {
    if (selectedItems.length === 0) return;
    
    if (!confirm(`Publish ${selectedItems.length} item yang dipilih?`)) return;
    
    try {
        const promises = selectedItems.map(id => 
            fetch(`${API_BASE_URL}/gallery/${id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: 'published'
                })
            })
        );

        await Promise.all(promises);
        
        showAlert(`${selectedItems.length} item berhasil dipublish!`, 'success');
        selectedItems = [];
        await loadDraftData();
        
    } catch (error) {
        console.error('Error publishing:', error);
        showAlert('Gagal publish beberapa item', 'danger');
    }
}

// Edit item
function editItem(itemId) {
    // Redirect ke admin.html dengan edit mode
    window.location.href = `admin.html?edit=${itemId}`;
}

// Delete item
async function deleteItem(itemId) {
    if (!confirm('Apakah Anda yakin ingin menghapus item ini?')) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/gallery/${itemId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
                'Accept': 'application/json'
            }
        });

        if (!response.ok) throw new Error('Failed to delete');

        showAlert('Item berhasil dihapus', 'success');
        await loadDraftData();
        
    } catch (error) {
        console.error('Error deleting:', error);
        showAlert('Gagal menghapus item', 'danger');
    }
}

// Initialize search
function initializeSearch() {
    const searchBox = document.getElementById('searchBox');
    
    searchBox.addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        
        const filtered = draftData.filter(item => 
            item.title.toLowerCase().includes(searchTerm) ||
            item.description.toLowerCase().includes(searchTerm) ||
            item.category.toLowerCase().includes(searchTerm)
        );
        
        renderDraftTable(filtered);
    });
}

// Show alert
function showAlert(message, type = 'info') {
    const alertContainer = document.getElementById('alertContainer');
    
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.style.cssText = `
        padding: 1rem 1.5rem;
        margin-bottom: 1rem;
        border-radius: 8px;
        background: ${type === 'success' ? '#d4edda' : type === 'danger' ? '#f8d7da' : '#d1ecf1'};
        color: ${type === 'success' ? '#155724' : type === 'danger' ? '#721c24' : '#0c5460'};
        border-left: 4px solid ${type === 'success' ? '#28a745' : type === 'danger' ? '#dc3545' : '#17a2b8'};
        animation: slideInDown 0.3s ease;
    `;
    alert.textContent = message;
    
    alertContainer.appendChild(alert);
    
    setTimeout(() => {
        alert.style.animation = 'slideOutUp 0.3s ease';
        setTimeout(() => alert.remove(), 300);
    }, 3000);
}

// Show loading
function showLoading(show) {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.style.display = show ? 'flex' : 'none';
    }
}

// Add animations
const style = document.createElement('style');
style.textContent = `
    .loading {
        display: none;
        justify-content: center;
        align-items: center;
        padding: 2rem;
        background: #fff;
        border-radius: 10px;
        margin-bottom: 1rem;
    }
    
    .spinner {
        border: 4px solid #f3f3f3;
        border-top: 4px solid #ffd700;
        border-radius: 50%;
        width: 40px;
        height: 40px;
        animation: spin 1s linear infinite;
        margin-right: 1rem;
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
    
    @keyframes slideInDown {
        from {
            opacity: 0;
            transform: translateY(-20px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    @keyframes slideOutUp {
        from {
            opacity: 1;
            transform: translateY(0);
        }
        to {
            opacity: 0;
            transform: translateY(-20px);
        }
    }
`;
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
document.head.appendChild(style);