// SMKN 4 BOGOR Gallery JavaScript - Modern School Website
const API_BASE_URL = 'http://127.0.0.1:8000/api'; 


document.addEventListener('DOMContentLoaded', function() {
    initializeNavbar();
    loadGalleryFromAPI();
    initializeModal();
    initializeScrollEffects();
    initializeHeroButton();
});

// Load gallery data from API
async function loadGalleryFromAPI() {
    try {
        showLoading(true);
        
    const response = await fetch(`${API_BASE_URL}/gallery/published`, {
    headers: {
        'Accept': 'application/json'
    }
});


        if (!response.ok) {
            throw new Error('Failed to load gallery');
        }

        const result = await response.json();
        
        if (result.success && result.data) {
            renderGalleryItems(result.data);
            initializeGallery();
            updateFilterCounts(result.data);
        }
        
    } catch (error) {
        console.error('Error loading gallery:', error);
        showError('Gagal memuat gallery. Silakan refresh halaman.');
    } finally {
        showLoading(false);
    }
}

// Render gallery items
function renderGalleryItems(items) {
    const galleryContainer = document.getElementById('gallery');
    
    if (!galleryContainer) {
        console.error('Gallery container not found');
        return;
    }

    if (items.length === 0) {
        galleryContainer.innerHTML = `
            <div class="col-12 text-center py-5">
                <h3>Belum ada item gallery</h3>
                <p>Gallery akan segera diperbarui</p>
            </div>
        `;
        return;
    }

    galleryContainer.innerHTML = items.map(item => {
        // ✅ PASTIKAN image_url ada
        const imageUrl = item.image_url || '';
        
        return `
        <div class="col-lg-4 col-md-6 gallery-col">
            <div class="gallery-item" data-category="${item.category}">
                <div class="gallery-image" data-id="${item.id}">
                    <img 
                        src="${imageUrl}" 
                        alt="${item.title}" 
                        loading="lazy" 
                        onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22300%22%3E%3Crect fill=%22%23ddd%22 width=%22400%22 height=%22300%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 fill=%22%23999%22 text-anchor=%22middle%22 dominant-baseline=%22middle%22 font-size=%2224%22%3ENo Image%3C/text%3E%3C/svg%3E';"
                        style="width: 100%; height: 280px; object-fit: cover;"
                    >
                    <div class="gallery-overlay">
                        <div class="gallery-info">
                            <h5>${item.title}</h5>
                            <p>${item.description}</p>
                            <p class="text-white-50"><small>${formatDate(item.date)}</small></p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    }).join('');
}

// Format date to Indonesian format
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
}

// Update filter counts
function updateFilterCounts(items) {
    const counts = {
        all: items.length,
        pembelajaran: 0,
        ekstrakurikuler: 0,
        prestasi: 0,
        fasilitas: 0,
        kegiatan: 0
    };

    items.forEach(item => {
        if (counts.hasOwnProperty(item.category)) {
            counts[item.category]++;
        }
    });

    // Update button labels with counts
    document.querySelectorAll('.btn-filter').forEach(btn => {
        const category = btn.getAttribute('data-filter');
        if (category === 'all') {
            const currentText = btn.textContent.trim().split('(')[0].trim();
            btn.innerHTML = `${currentText} <span class="badge bg-warning text-dark ms-1">${counts.all}</span>`;
        } else if (counts.hasOwnProperty(category)) {
            const currentText = btn.textContent.trim().split('(')[0].trim();
            btn.innerHTML = `${currentText} <span class="badge bg-warning text-dark ms-1">${counts[category]}</span>`;
        }
    });
}

// Show loading indicator
function showLoading(show) {
    const galleryContainer = document.getElementById('gallery');
    
    if (show) {
        if (galleryContainer) {
            galleryContainer.innerHTML = `
                <div class="col-12 text-center py-5">
                    <div class="spinner-border text-warning" role="status" style="width: 3rem; height: 3rem;">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    <p class="mt-3 h5">Memuat gallery...</p>
                </div>
            `;
        }
    }
}

// Show error message
function showError(message) {
    const galleryContainer = document.getElementById('gallery');
    
    if (galleryContainer) {
        galleryContainer.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger" role="alert">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    ${message}
                    <button onclick="loadGalleryFromAPI()" class="btn btn-sm btn-outline-danger ms-3">
                        <i class="fas fa-sync-alt me-1"></i>Coba Lagi
                    </button>
                </div>
            </div>
        `;
    }
}

// Navbar functionality
function initializeNavbar() {
    const navbar = document.querySelector('.navbar');
    
    window.addEventListener('scroll', function() {
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(0, 0, 0, 0.98)';
            navbar.style.padding = '10px 0';
        } else {
            navbar.style.background = 'rgba(0, 0, 0, 0.95)';
            navbar.style.padding = '15px 0';
        }
    });

    const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href && href.startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
        });
    });
}

// Gallery filtering functionality
function initializeGallery() {
    const filterButtons = document.querySelectorAll('.btn-filter');
    const loadMoreBtn = document.getElementById('loadMore');

    showInitialItems();

    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            const filter = this.getAttribute('data-filter');
            
            filterButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            filterGalleryItems(filter);
            
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = 'scale(1)';
            }, 150);
        });
    });

    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', function() {
            loadMoreItems();
            this.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Loading...';
            
            setTimeout(() => {
                this.innerHTML = '<i class="fas fa-check me-2"></i>Semua item ditampilkan';
                this.disabled = true;
                this.classList.add('btn-success');
                this.classList.remove('btn-outline-primary');
            }, 1000);
        });
    }
}

function showInitialItems() {
    const items = document.querySelectorAll('.gallery-col');
    items.forEach((item, index) => {
        if (index >= 6) {
            item.style.display = 'none';
        }
    });
    
    // Show/hide load more button
    const loadMoreBtn = document.getElementById('loadMore');
    if (loadMoreBtn) {
        loadMoreBtn.style.display = items.length > 6 ? 'inline-block' : 'none';
    }
}

function loadMoreItems() {
    const hiddenItems = document.querySelectorAll('.gallery-col[style*="display: none"]');
    hiddenItems.forEach((item, index) => {
        setTimeout(() => {
            item.style.display = 'block';
            item.style.opacity = '0';
            item.style.transform = 'translateY(30px)';
            
            setTimeout(() => {
                item.style.transition = 'all 0.5s ease';
                item.style.opacity = '1';
                item.style.transform = 'translateY(0)';
            }, 50);
        }, index * 100);
    });
}

function filterGalleryItems(filter) {
    const items = document.querySelectorAll('.gallery-col');
    let visibleCount = 0;
    
    items.forEach((item, index) => {
        const galleryItem = item.querySelector('.gallery-item');
        const category = galleryItem.getAttribute('data-category');
        
        if (filter === 'all' || category === filter) {
            setTimeout(() => {
                item.classList.remove('hide');
                item.style.display = 'block';
                visibleCount++;
            }, index * 50);
        } else {
            item.classList.add('hide');
            setTimeout(() => {
                item.style.display = 'none';
            }, 300);
        }
    });
    
    // Hide load more button when filtering
    const loadMoreBtn = document.getElementById('loadMore');
    if (loadMoreBtn && filter !== 'all') {
        loadMoreBtn.style.display = 'none';
    } else if (loadMoreBtn) {
        setTimeout(() => {
            loadMoreBtn.style.display = visibleCount > 6 ? 'inline-block' : 'none';
            loadMoreBtn.disabled = false;
            loadMoreBtn.classList.remove('btn-success');
            loadMoreBtn.classList.add('btn-outline-primary');
            loadMoreBtn.innerHTML = '<i class="fas fa-plus me-2"></i>Tampilkan Lebih Banyak';
        }, 500);
    }
}

// Modal functionality
function initializeModal() {
    const modal = document.getElementById('imageModal');
    const modalImage = document.getElementById('modalImage');
    const modalTitle = document.getElementById('modalTitle');
    const modalDescription = document.getElementById('modalDescription');
    const closeBtn = document.querySelector('.close-btn');

    // Use event delegation for dynamically loaded items
    document.addEventListener('click', function(e) {
        const galleryImage = e.target.closest('.gallery-image');
        if (galleryImage) {
            const img = galleryImage.querySelector('img');
            const title = galleryImage.querySelector('.gallery-info h5');
            const description = galleryImage.querySelector('.gallery-info p:first-of-type');
            
            openModal(
                img.src, 
                img.alt, 
                title ? title.textContent : 'SMKN 4 Bogor', 
                description ? description.textContent : 'Dokumentasi kegiatan sekolah'
            );
        }
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }
    
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeModal();
            }
        });
    }

    document.addEventListener('keydown', function(e) {
        if (modal && modal.classList.contains('show') && e.key === 'Escape') {
            closeModal();
        }
    });

    function openModal(imgSrc, imgAlt, title, description) {
        if (!modal || !modalImage) return;
        
        modalImage.src = imgSrc;
        modalImage.alt = imgAlt;
        modalTitle.textContent = title;
        modalDescription.textContent = description;
        
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        
        modalImage.style.opacity = '0';
        modalImage.style.transform = 'scale(0.8)';
        
        setTimeout(() => {
            modalImage.style.transition = 'all 0.3s ease';
            modalImage.style.opacity = '1';
            modalImage.style.transform = 'scale(1)';
        }, 50);
    }

    function closeModal() {
        if (!modal) return;
        
        modal.classList.remove('show');
        document.body.style.overflow = 'auto';
        
        setTimeout(() => {
            if (!modal.classList.contains('show')) {
                modalImage.src = '';
                modalTitle.textContent = '';
                modalDescription.textContent = '';
            }
        }, 300);
    }
}

// Scroll effects and animations
function initializeScrollEffects() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    setTimeout(() => {
        const galleryItems = document.querySelectorAll('.gallery-item');
        galleryItems.forEach((item, index) => {
            item.style.opacity = '0';
            item.style.transform = 'translateY(30px)';
            item.style.transition = `all 0.6s ease ${index * 0.1}s`;
            observer.observe(item);
        });
    }, 100);

    const sectionTitles = document.querySelectorAll('.section-title, .section-subtitle');
    sectionTitles.forEach(title => {
        title.style.opacity = '0';
        title.style.transform = 'translateY(20px)';
        title.style.transition = 'all 0.6s ease';
        observer.observe(title);
    });
}

// Hero button functionality
function initializeHeroButton() {
    const heroBtn = document.querySelector('.hero-btn');
    
    if (heroBtn) {
        heroBtn.addEventListener('click', function() {
            const gallerySection = document.querySelector('.gallery-section');
            if (gallerySection) {
                gallerySection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    }
}

// Add search functionality
function initializeSearch() {
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Cari foto...';
    searchInput.className = 'form-control search-input';
    searchInput.style.maxWidth = '300px';
    searchInput.style.margin = '0 auto 30px';
    searchInput.style.borderRadius = '25px';
    searchInput.style.border = '2px solid #e9ecef';
    searchInput.style.padding = '10px 20px';

    const filterContainer = document.querySelector('.filter-buttons')?.parentNode;
    if (filterContainer) {
        filterContainer.insertBefore(searchInput, filterContainer.firstChild);

        searchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            const galleryItems = document.querySelectorAll('.gallery-col');

            galleryItems.forEach(item => {
                const title = item.querySelector('.gallery-info h5')?.textContent.toLowerCase() || '';
                const description = item.querySelector('.gallery-info p')?.textContent.toLowerCase() || '';
                
                if (title.includes(searchTerm) || description.includes(searchTerm) || searchTerm === '') {
                    item.style.display = 'block';
                    item.classList.remove('hide');
                } else {
                    item.style.display = 'none';
                    item.classList.add('hide');
                }
            });
        });
    }
}

// Initialize search after gallery loads
setTimeout(initializeSearch, 500);

// Console welcome message
console.log('%c🏫 SMKN 4 BOGOR Gallery', 'color: #ffc107; font-size: 20px; font-weight: bold;');
console.log('%cWebsite loaded successfully! 🚀', 'color: #28a745; font-size: 14px;');   