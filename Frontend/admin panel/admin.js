// Admin Panel JavaScript untuk SMKN 4 BOGOR
// API Base URL - sesuaikan dengan URL Laravel Anda
const API_BASE_URL = 'http://127.0.0.1:8000/api';
let API_TOKEN = localStorage.getItem('auth_token');

// Gallery data storage
let galleryData = [];
let currentEditId = null;
let currentUser = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    initializeAdmin();
    loadGalleryData();
    initializeSearch();
    initializeFilters();
    initializeForm();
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
        currentUser = JSON.parse(userData);
        
        // Check if user is admin
        if (!currentUser.is_admin) {
            alert('Access denied. Admin privileges required.');
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_data');
            window.location.href = 'login.html';
            return;
        }
        
        // Update admin badge with user name
        const adminBadge = document.querySelector('.admin-badge');
        if (adminBadge && currentUser.name) {
            adminBadge.textContent = currentUser.name;
        }
        
        // Add logout button to nav-container
        addLogoutButton();
        
    } catch (error) {
        console.error('Auth error:', error);
        window.location.href = 'login.html';
    }
}

// Add logout button
function addLogoutButton() {
    const navContainer = document.querySelector('.nav-container');
    
    // Check if logout button already exists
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
            API_TOKEN = localStorage.getItem('auth_token');
            
            const response = await fetch(`${API_BASE_URL}/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            });

            if (response.ok) {
                showAlert('Berhasil logout', 'success');
            }
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            // Clear local storage and redirect regardless of API response
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_data');
            setTimeout(() => {
                window.location.href = '../index.html';
            }, 1000);
        }
    }
}

// Initialize admin panel
function initializeAdmin() {
    console.log('Admin Panel Initialized');
    updateStats();
}

// Load gallery data from API
async function loadGalleryData() {
    showLoading(true);
    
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
        
        renderGalleryTable(galleryData);
        updateStats();
        updateCategoryCounts();
        
    } catch (error) {
        console.error('Error loading gallery:', error);
        showAlert('Gagal memuat data gallery', 'danger');
        galleryData = [];
    } finally {
        showLoading(false);
    }
}

// Render gallery table - DIPERBAIKI UNTUK MENAMPILKAN FOTO
function renderGalleryTable(data) {
    const tbody = document.getElementById('galleryTableBody');
    const emptyState = document.getElementById('emptyState');
    const galleryTable = document.querySelector('.gallery-table');
    
    if (!data || data.length === 0) {
        tbody.innerHTML = '';
        if (galleryTable) galleryTable.style.display = 'none';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }
    
    if (galleryTable) galleryTable.style.display = 'block';
    if (emptyState) emptyState.style.display = 'none';
    
    tbody.innerHTML = data.map(item => {
        const imageUrl = item.image_url || null;
        
        return `
            <tr data-id="${item.id}">
                <td>
                    <div class="table-img" style="overflow: hidden;">
                        ${imageUrl ? 
                            `<img src="${imageUrl}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;" onerror="this.style.display='none'; this.parentElement.innerHTML='<span style=color:#999>No Image</span>'">` 
                            : 
                            '<span style="color: #999;">No Image</span>'
                        }
                    </div>
                </td>
                <td>
                    <strong>${item.title}</strong>
                </td>
                <td>
                    <span class="category-tag">${getCategoryLabel(item.category)}</span>
                </td>
                <td>${formatDate(item.date || item.created_at)}</td>
                <td>
                    <span class="status-badge status-${item.status}">
                        ${item.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-info" onclick="viewItem(${item.id})" style="padding: 0.5rem 1rem; margin-right: 0.5rem;">
                        👁️ View
                    </button>
                    <button class="btn btn-primary" onclick="editItem(${item.id})" style="padding: 0.5rem 1rem; margin-right: 0.5rem;">
                        ✏️ Edit
                    </button>
                    <button class="btn btn-danger" onclick="deleteItem(${item.id})" style="padding: 0.5rem 1rem;">
                        🗑️ Delete
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Get category label with emoji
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

// Update statistics
function updateStats() {
    const total = galleryData.length;
    const published = galleryData.filter(item => item.status === 'published').length;
    const draft = galleryData.filter(item => item.status === 'draft').length;
    const categories = [...new Set(galleryData.map(item => item.category))].length;

    document.getElementById('totalItems').textContent = total;
    document.getElementById('publishedItems').textContent = published;
    document.getElementById('draftItems').textContent = draft;
    document.getElementById('categoryCount').textContent = categories;
}

// Update category counts
function updateCategoryCounts() {
    const counts = {
        all: galleryData.length,
        pembelajaran: 0,
        ekstrakurikuler: 0,
        prestasi: 0,
        fasilitas: 0,
        kegiatan: 0
    };

    galleryData.forEach(item => {
        if (counts.hasOwnProperty(item.category)) {
            counts[item.category]++;
        }
    });

    document.getElementById('countAll').textContent = counts.all;
    document.getElementById('countPembelajaran').textContent = counts.pembelajaran;
    document.getElementById('countEkstrakurikuler').textContent = counts.ekstrakurikuler;
    document.getElementById('countPrestasi').textContent = counts.prestasi;
    document.getElementById('countFasilitas').textContent = counts.fasilitas;
    document.getElementById('countKegiatan').textContent = counts.kegiatan;
}

// Initialize search
function initializeSearch() {
    const searchBox = document.getElementById('searchBox');
    
    if (searchBox) {
        searchBox.addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase();
            
            const filtered = galleryData.filter(item => 
                item.title.toLowerCase().includes(searchTerm) ||
                item.description.toLowerCase().includes(searchTerm) ||
                item.category.toLowerCase().includes(searchTerm)
            );
            
            renderGalleryTable(filtered);
        });
    }
}

// Initialize filters
function initializeFilters() {
    const filterTabs = document.querySelectorAll('.filter-tab');
    
    filterTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            // Remove active class from all tabs
            filterTabs.forEach(t => t.classList.remove('active'));
            // Add active class to clicked tab
            this.classList.add('active');
            
            const category = this.getAttribute('data-category');
            
            if (category === 'all') {
                renderGalleryTable(galleryData);
            } else {
                const filtered = galleryData.filter(item => item.category === category);
                renderGalleryTable(filtered);
            }
        });
    });
}

// Initialize form - DIPERBAIKI UNTUK PREVIEW FOTO
function initializeForm() {
    const form = document.getElementById('itemForm');
    const photoInput = document.getElementById('itemPhoto');
    
    if (photoInput) {
        // Photo preview - PERBAIKAN
        photoInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                // Validasi ukuran file (max 5MB)
                if (file.size > 200 * 1024 * 1024) {
                    showAlert('Ukuran file terlalu besar! Maksimal 200MB', 'danger');
                    photoInput.value = '';
                    return;
                }
                
                // Validasi tipe file
                if (!file.type.startsWith('image/')) {
                    showAlert('File harus berupa gambar!', 'danger');
                    photoInput.value = '';
                    return;
                }
                
                const reader = new FileReader();
                reader.onload = function(e) {
                    const preview = document.getElementById('imagePreview');
                    if (preview) {
                        preview.innerHTML = `
                            <img src="${e.target.result}" style="max-width: 200px; max-height: 150px; border-radius: 8px; margin-top: 1rem; display: block;">
                            <p style="margin-top: 0.5rem; color: #666; font-size: 0.9rem;">${file.name}</p>
                        `;
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }
    
    // Form submit
    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            await saveItem();
        });
    }
}

// Open modal
function openModal(mode, itemId = null) {
    const modal = document.getElementById('itemModal');
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('itemForm');
    
    if (!modal) return;
    
    modal.style.display = 'block';
    
    if (mode === 'add') {
        modalTitle.textContent = 'Tambah Item Gallery';
        form.reset();
        document.getElementById('imagePreview').innerHTML = '';
        currentEditId = null;
        
        // Set default date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('itemDate').value = today;
    } else if (mode === 'edit' && itemId) {
        modalTitle.textContent = 'Edit Item Gallery';
        currentEditId = itemId;
        loadItemData(itemId);
    }
}

// Close modal
function closeModal() {
    const modal = document.getElementById('itemModal');
    if (modal) {
        modal.style.display = 'none';
    }
    currentEditId = null;
    
    // Reset form
    const form = document.getElementById('itemForm');
    if (form) {
        form.reset();
    }
    
    // Clear preview
    const preview = document.getElementById('imagePreview');
    if (preview) {
        preview.innerHTML = '';
    }
}

// Load item data for editing - DIPERBAIKI
function loadItemData(itemId) {
    const item = galleryData.find(i => i.id === itemId);
    
    if (item) {
        document.getElementById('itemTitle').value = item.title;
        document.getElementById('itemCategory').value = item.category;
        document.getElementById('itemDate').value = item.date || item.created_at.split('T')[0];
        document.getElementById('itemStatus').value = item.status;
        document.getElementById('itemDescription').value = item.description;
        
        const imageUrl = item.image_url || null;
        
        if (imageUrl) {
            document.getElementById('imagePreview').innerHTML = `
                <img src="${imageUrl}" style="max-width: 200px; max-height: 150px; border-radius: 8px; margin-top: 1rem; display: block;" onerror="this.style.display='none'">
                <p style="margin-top: 0.5rem; color: #666; font-size: 0.9rem;">Foto saat ini - Upload foto baru untuk mengganti</p>
            `;
        }
    }
}

// Save item (create or update) - SUDAH BENAR, TIDAK PERLU DIUBAH
async function saveItem() {
    const submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '⏳ Menyimpan...';
    
    try {
        const formData = new FormData();
        formData.append('title', document.getElementById('itemTitle').value);
        formData.append('category', document.getElementById('itemCategory').value);
        formData.append('date', document.getElementById('itemDate').value);
        formData.append('status', document.getElementById('itemStatus').value);
        formData.append('description', document.getElementById('itemDescription').value);
        
        const photoFile = document.getElementById('itemPhoto').files[0];
        if (photoFile) {
            formData.append('photo', photoFile);
        }
        
        let url = `${API_BASE_URL}/gallery`;
        let method = 'POST';
        
        if (currentEditId) {
            url = `${API_BASE_URL}/gallery/${currentEditId}`;
            formData.append('_method', 'PUT');
        }
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
                'Accept': 'application/json'
            },
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to save item');
        }

        const result = await response.json();
        
        showAlert(currentEditId ? 'Item berhasil diupdate' : 'Item berhasil ditambahkan', 'success');
        closeModal();
        await loadGalleryData(); // Reload data untuk menampilkan foto baru
        
    } catch (error) {
        console.error('Error saving item:', error);
        showAlert('Gagal menyimpan item: ' + error.message, 'danger');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '💾 Simpan';
    }
}

function viewItem(itemId) {
    const item = galleryData.find(i => i.id === itemId);
    
    if (item) {
        
        const imageUrl = item.image_url || null;
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h3>${item.title}</h3>
                    <button class="close-btn" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div style="padding: 1rem 0;">
                    ${imageUrl ? `
                        <img src="${imageUrl}" alt="${item.title}" style="width: 100%; max-height: 400px; object-fit: contain; border-radius: 10px; margin-bottom: 1rem;" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';">
                        <p style="display: none; color: #999; text-align: center; padding: 2rem;">Gambar tidak dapat dimuat</p>
                    ` : '<p style="color: #999; text-align: center; padding: 2rem;">Tidak ada foto</p>'}
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                        <div>
                            <strong>Kategori:</strong>
                            <p>${getCategoryLabel(item.category)}</p>
                        </div>
                        <div>
                            <strong>Status:</strong>
                            <p><span class="status-badge status-${item.status}">${item.status}</span></p>
                        </div>
                        <div>
                            <strong>Tanggal:</strong>
                            <p>${formatDate(item.date || item.created_at)}</p>
                        </div>
                    </div>
                    <div>
                        <strong>Deskripsi:</strong>
                        <p style="margin-top: 0.5rem;">${item.description}</p>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
}

// Edit item
function editItem(itemId) {
    openModal('edit', itemId);
}

// Delete item
async function deleteItem(itemId) {
    if (!confirm('Apakah Anda yakin ingin menghapus item ini?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/gallery/${itemId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to delete item');
        }

        showAlert('Item berhasil dihapus', 'success');
        await loadGalleryData();
        
    } catch (error) {
        console.error('Error deleting item:', error);
        showAlert('Gagal menghapus item', 'danger');
    }
}

// Show alert
function showAlert(message, type = 'info') {
    const alertContainer = document.getElementById('alertContainer');
    
    if (!alertContainer) return;
    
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
document.head.appendChild(style);

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('itemModal');
    if (event.target === modal) {
        closeModal();
    }
};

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