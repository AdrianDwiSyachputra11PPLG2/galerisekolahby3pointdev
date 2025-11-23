@extends('layouts.admin')

@section('title', 'Gallery Management')

@section('content')
<div class="d-sm-flex align-items-center justify-content-between mb-4">
    <h1 class="h3 mb-0 text-gray-800">
        <i class="fas fa-images me-2"></i>Gallery Management
    </h1>
    <a href="{{ route('admin.galleries.create') }}" class="btn btn-primary">
        <i class="fas fa-plus me-1"></i>Add New Gallery
    </a>
</div>

<!-- Filter and Search Row -->
<div class="card shadow mb-4">
    <div class="card-body">
        <form method="GET" action="{{ route('admin.galleries.index') }}" class="row g-3">
            <div class="col-md-4">
                <label for="search" class="form-label">Search</label>
                <input type="text" class="form-control" id="search" name="search" 
                       value="{{ request('search') }}" placeholder="Search by title or description...">
            </div>
            <div class="col-md-2">
                <label for="status" class="form-label">Status</label>
                <select class="form-select" id="status" name="status">
                    <option value="">All Status</option>
                    <option value="active" {{ request('status') == 'active' ? 'selected' : '' }}>Active</option>
                    <option value="inactive" {{ request('status') == 'inactive' ? 'selected' : '' }}>Inactive</option>
                </select>
            </div>
            <div class="col-md-2">
                <label for="sort_by" class="form-label">Sort By</label>
                <select class="form-select" id="sort_by" name="sort_by">
                    <option value="created_at" {{ request('sort_by', 'created_at') == 'created_at' ? 'selected' : '' }}>Created Date</option>
                    <option value="title" {{ request('sort_by') == 'title' ? 'selected' : '' }}>Title</option>
                    <option value="file_size" {{ request('sort_by') == 'file_size' ? 'selected' : '' }}>File Size</option>
                    <option value="updated_at" {{ request('sort_by') == 'updated_at' ? 'selected' : '' }}>Updated Date</option>
                </select>
            </div>
            <div class="col-md-2">
                <label for="sort_order" class="form-label">Order</label>
                <select class="form-select" id="sort_order" name="sort_order">
                    <option value="desc" {{ request('sort_order', 'desc') == 'desc' ? 'selected' : '' }}>Descending</option>
                    <option value="asc" {{ request('sort_order') == 'asc' ? 'selected' : '' }}>Ascending</option>
                </select>
            </div>
            <div class="col-md-2">
                <label class="form-label">&nbsp;</label>
                <div class="d-grid">
                    <button type="submit" class="btn btn-outline-primary">
                        <i class="fas fa-search me-1"></i>Filter
                    </button>
                </div>
            </div>
        </form>
    </div>
</div>

<!-- Bulk Actions -->
@if($galleries->count() > 0)
<div class="card shadow mb-4">
    <div class="card-body">
        <form id="bulkActionForm" method="POST" action="{{ route('admin.galleries.index') }}">
            @csrf
            <div class="row align-items-center">
                <div class="col-md-3">
                    <select class="form-select" name="action" id="bulkAction">
                        <option value="">Select Bulk Action</option>
                        <option value="activate">Activate Selected</option>
                        <option value="deactivate">Deactivate Selected</option>
                        <option value="delete">Delete Selected</option>
                    </select>
                </div>
                <div class="col-md-3">
                    <button type="button" class="btn btn-outline-secondary" id="applyBulkAction" disabled>
                        Apply to Selected
                    </button>
                </div>
                <div class="col-md-6 text-end">
                    <span id="selectedCount" class="text-muted">0 items selected</span>
                </div>
            </div>
        </form>
    </div>
</div>
@endif

<!-- Galleries Grid -->
@if($galleries->count() > 0)
<div class="row">
    @foreach($galleries as $gallery)
    <div class="col-lg-4 col-md-6 mb-4">
        <div class="card shadow h-100">
            <div class="card-header d-flex justify-content-between align-items-center">
                <div class="form-check">
                    <input class="form-check-input gallery-checkbox" type="checkbox" 
                           value="{{ $gallery->id }}" id="gallery{{ $gallery->id }}">
                </div>
                <div class="dropdown">
                    <button class="btn btn-sm btn-outline-secondary dropdown-toggle" type="button" 
                            data-bs-toggle="dropdown">
                        <i class="fas fa-ellipsis-v"></i>
                    </button>
                    <ul class="dropdown-menu">
                        <li><a class="dropdown-item" href="{{ route('admin.galleries.show', $gallery) }}">
                            <i class="fas fa-eye me-2"></i>View
                        </a></li>
                        <li><a class="dropdown-item" href="{{ route('admin.galleries.edit', $gallery) }}">
                            <i class="fas fa-edit me-2"></i>Edit
                        </a></li>
                        <li><hr class="dropdown-divider"></li>
                        <li><a class="dropdown-item text-danger" href="#" 
                               onclick="deleteGallery({{ $gallery->id }}, '{{ $gallery->title }}')">
                            <i class="fas fa-trash me-2"></i>Delete
                        </a></li>
                    </ul>
                </div>
            </div>
            
            <div class="position-relative">
                <img src="{{ $gallery->image_url }}" class="card-img-top" alt="{{ $gallery->title }}" 
                     style="height: 250px; object-fit: cover;">
                <div class="position-absolute top-0 end-0 m-2">
                    <span class="badge {{ $gallery->is_active ? 'bg-success' : 'bg-danger' }}">
                        {{ $gallery->is_active ? 'Active' : 'Inactive' }}
                    </span>
                </div>
            </div>
            
            <div class="card-body">
                <h5 class="card-title">{{ Str::limit($gallery->title, 30) }}</h5>
                @if($gallery->description)
                    <p class="card-text text-muted">{{ Str::limit($gallery->description, 80) }}</p>
                @endif
                
                <div class="row text-center small text-muted mb-3">
                    <div class="col-4">
                        <i class="fas fa-weight me-1"></i>
                        {{ number_format($gallery->file_size / 1024, 1) }}KB
                    </div>
                    <div class="col-4">
                        <i class="fas fa-file-image me-1"></i>
                        {{ strtoupper(pathinfo($gallery->image_name, PATHINFO_EXTENSION)) }}
                    </div>
                    <div class="col-4">
                        <i class="fas fa-calendar me-1"></i>
                        {{ $gallery->created_at->format('M d') }}
                    </div>
                </div>
            </div>
            
            <div class="card-footer">
                <div class="d-flex justify-content-between align-items-center">
                    <div class="btn-group" role="group">
                        <a href="{{ route('admin.galleries.show', $gallery) }}" 
                           class="btn btn-sm btn-outline-info" title="View">
                            <i class="fas fa-eye"></i>
                        </a>
                        <a href="{{ route('admin.galleries.edit', $gallery) }}" 
                           class="btn btn-sm btn-outline-warning" title="Edit">
                            <i class="fas fa-edit"></i>
                        </a>
                    </div>
                    
                    <div class="form-check form-switch">
                        <input class="form-check-input status-toggle" type="checkbox" 
                               data-id="{{ $gallery->id }}" 
                               {{ $gallery->is_active ? 'checked' : '' }}
                               title="Toggle Status">
                    </div>
                </div>
            </div>
        </div>
    </div>
    @endforeach
</div>

<!-- Pagination -->
<div class="d-flex justify-content-center">
    {{ $galleries->links() }}
</div>

@else
<!-- Empty State -->
<div class="card shadow">
    <div class="card-body text-center py-5">
        <i class="fas fa-images fa-4x text-muted mb-4"></i>
        <h4 class="text-muted">No galleries found</h4>
        <p class="text-muted mb-4">
            @if(request()->has('search') || request()->has('status'))
                No galleries match your current filters. Try adjusting your search criteria.
            @else
                You haven't created any galleries yet. Start by adding your first gallery!
            @endif
        </p>
        @if(!request()->has('search') && !request()->has('status'))
            <a href="{{ route('admin.galleries.create') }}" class="btn btn-primary">
                <i class="fas fa-plus me-2"></i>Create Your First Gallery
            </a>
        @else
            <a href="{{ route('admin.galleries.index') }}" class="btn btn-outline-primary me-2">
                <i class="fas fa-times me-1"></i>Clear Filters
            </a>
            <a href="{{ route('admin.galleries.create') }}" class="btn btn-primary">
                <i class="fas fa-plus me-1"></i>Add New Gallery
            </a>
        @endif
    </div>
</div>
@endif

<!-- Delete Confirmation Modal -->
<div class="modal fade" id="deleteModal" tabindex="-1">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title">Confirm Deletion</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body">
                <p>Are you sure you want to delete the gallery "<strong id="deleteGalleryTitle"></strong>"?</p>
                <p class="text-danger small">This action cannot be undone and will permanently delete the image file.</p>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <form id="deleteForm" method="POST" style="display: inline;">
                    @csrf
                    @method('DELETE')
                    <button type="submit" class="btn btn-danger">
                        <i class="fas fa-trash me-1"></i>Delete Gallery
                    </button>
                </form>
            </div>
        </div>
    </div>
</div>
@endsection

@section('extra-js')
<script>
$(document).ready(function() {
    // Status toggle functionality
    $('.status-toggle').change(function() {
        const galleryId = $(this).data('id');
        const isChecked = $(this).prop('checked');
        const toggleSwitch = $(this);
        
        $.ajax({
            url: `/admin/galleries/${galleryId}/toggle-status`,
            method: 'POST',
            data: {
                _token: $('meta[name="csrf-token"]').attr('content')
            },
            beforeSend: function() {
                toggleSwitch.prop('disabled', true);
            },
            success: function(response) {
                if (response.success) {
                    // Update badge
                    const card = toggleSwitch.closest('.card');
                    const badge = card.find('.badge');
                    if (response.is_active) {
                        badge.removeClass('bg-danger').addClass('bg-success').text('Active');
                    } else {
                        badge.removeClass('bg-success').addClass('bg-danger').text('Inactive');
                    }
                    
                    // Show success message
                    showAlert('success', response.message);
                }
            },
            error: function(xhr) {
                // Revert toggle state
                toggleSwitch.prop('checked', !isChecked);
                showAlert('danger', 'Error updating gallery status');
            },
            complete: function() {
                toggleSwitch.prop('disabled', false);
            }
        });
    });
    
    // Bulk selection functionality
    $('.gallery-checkbox').change(function() {
        updateBulkActionState();
    });
    
    // Select all checkbox
    $('#selectAll').change(function() {
        $('.gallery-checkbox').prop('checked', $(this).prop('checked'));
        updateBulkActionState();
    });
    
    // Bulk action apply
    $('#applyBulkAction').click(function() {
        const action = $('#bulkAction').val();
        const selectedIds = $('.gallery-checkbox:checked').map(function() {
            return $(this).val();
        }).get();
        
        if (!action) {
            showAlert('warning', 'Please select a bulk action');
            return;
        }
        
        if (selectedIds.length === 0) {
            showAlert('warning', 'Please select at least one gallery');
            return;
        }
        
        let confirmMessage = '';
        switch (action) {
            case 'activate':
                confirmMessage = `Are you sure you want to activate ${selectedIds.length} selected galleries?`;
                break;
            case 'deactivate':
                confirmMessage = `Are you sure you want to deactivate ${selectedIds.length} selected galleries?`;
                break;
            case 'delete':
                confirmMessage = `Are you sure you want to delete ${selectedIds.length} selected galleries? This action cannot be undone.`;
                break;
        }
        
        if (confirm(confirmMessage)) {
            // Create form and submit
            const form = $('#bulkActionForm');
            
            // Remove existing hidden inputs
            form.find('input[name="gallery_ids[]"]').remove();
            
            // Add selected IDs as hidden inputs
            selectedIds.forEach(function(id) {
                form.append(`<input type="hidden" name="gallery_ids[]" value="${id}">`);
            });
            
            form.attr('action', '{{ route("admin.galleries.index") }}/bulk-action');
            form.submit();
        }
    });
    
    function updateBulkActionState() {
        const selectedCount = $('.gallery-checkbox:checked').length;
        $('#selectedCount').text(`${selectedCount} items selected`);
        $('#applyBulkAction').prop('disabled', selectedCount === 0);
    }
    
    function showAlert(type, message) {
        const alertHtml = `
            <div class="alert alert-${type} alert-dismissible fade show" role="alert">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'danger' ? 'exclamation-circle' : 'exclamation-triangle'} me-2"></i>
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        $('.main-content .container-fluid').prepend(alertHtml);
        
        // Auto-dismiss after 5 seconds
        setTimeout(function() {
            $('.alert').fadeOut('slow');
        }, 5000);
    }
});

function deleteGallery(id, title) {
    $('#deleteGalleryTitle').text(title);
    $('#deleteForm').attr('action', `/admin/galleries/${id}`);
    $('#deleteModal').modal('show');
}
</script>
@endsection