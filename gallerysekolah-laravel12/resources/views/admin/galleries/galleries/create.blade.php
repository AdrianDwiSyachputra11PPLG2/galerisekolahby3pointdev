@extends('layouts.admin')

@section('title', 'Create New Gallery')

@section('content')
<div class="d-sm-flex align-items-center justify-content-between mb-4">
    <h1 class="h3 mb-0 text-gray-800">
        <i class="fas fa-plus me-2"></i>Create New Gallery
    </h1>
    <a href="{{ route('admin.galleries.index') }}" class="btn btn-secondary">
        <i class="fas fa-arrow-left me-1"></i>Back to Galleries
    </a>
</div>

<div class="row justify-content-center">
    <div class="col-lg-8">
        <div class="card shadow">
            <div class="card-header">
                <h6 class="m-0 font-weight-bold text-primary">Gallery Information</h6>
            </div>
            <div class="card-body">
                <form method="POST" action="{{ route('admin.galleries.store') }}" enctype="multipart/form-data">
                    @csrf
                    
                    <div class="row">
                        <!-- Left Column - Form Fields -->
                        <div class="col-md-8">
                            <div class="mb-4">
                                <label for="title" class="form-label fw-bold">
                                    Title <span class="text-danger">*</span>
                                </label>
                                <input type="text" 
                                       class="form-control @error('title') is-invalid @enderror" 
                                       id="title" 
                                       name="title" 
                                       value="{{ old('title') }}" 
                                       required
                                       placeholder="Enter gallery title">
                                @error('title')
                                    <div class="invalid-feedback">{{ $message }}</div>
                                @enderror
                            </div>

                            <div class="mb-4">
                                <label for="description" class="form-label fw-bold">Description</label>
                                <textarea class="form-control @error('description') is-invalid @enderror" 
                                          id="description" 
                                          name="description" 
                                          rows="4"
                                          placeholder="Enter gallery description (optional)">{{ old('description') }}</textarea>
                                @error('description')
                                    <div class="invalid-feedback">{{ $message }}</div>
                                @enderror
                                <div class="form-text">Maximum 1000 characters</div>
                            </div>
                        </div>

                        <!-- Right Column - Image Upload -->
                        <div class="col-md-4">
                            <div class="mb-4">
                                <label for="image" class="form-label fw-bold">
                                    Image <span class="text-danger">*</span>
                                </label>
                                <div class="upload-area border border-2 border-dashed rounded p-4 text-center" 
                                     style="min-height: 200px; cursor: pointer;" 
                                     onclick="document.getElementById('image').click()">
                                    <div class="upload-placeholder">
                                        <i class="fas fa-cloud-upload-alt fa-3x text-muted mb-3"></i>
                                        <div class="h6">Click to upload image</div>
                                        <div class="text-muted small">or drag and drop</div>
                                        <div class="text-muted small mt-2">
                                            Supported formats: JPEG, PNG, JPG, GIF, WebP<br>
                                            Maximum file size: 5MB
                                        </div>
                                    </div>
                                    <div class="upload-preview" style="display: none;">
                                        <img id="preview-image" src="" alt="Preview" class="img-fluid rounded" style="max-height: 180px;">
                                        <div class="mt-2">
                                            <button type="button" class="btn btn-sm btn-outline-danger" onclick="clearImage()">
                                                <i class="fas fa-times me-1"></i>Remove
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                
                                <input type="file" 
                                       class="form-control d-none @error('image') is-invalid @enderror" 
                                       id="image" 
                                       name="image" 
                                       accept="image/*" 
                                       required>
                                       
                                @error('image')
                                    <div class="invalid-feedback d-block">{{ $message }}</div>
                                @enderror
                            </div>
                        </div>
                    </div>

                    <!-- Image Information Display -->
                    <div id="image-info" class="row mb-4" style="display: none;">
                        <div class="col-12">
                            <div class="alert alert-info">
                                <h6 class="alert-heading">
                                    <i class="fas fa-info-circle me-2"></i>Image Information
                                </h6>
                                <div class="row">
                                    <div class="col-md-3">
                                        <strong>File Name:</strong><br>
                                        <span id="file-name" class="text-muted"></span>
                                    </div>
                                    <div class="col-md-3">
                                        <strong>File Size:</strong><br>
                                        <span id="file-size" class="text-muted"></span>
                                    </div>
                                    <div class="col-md-3">
                                        <strong>Dimensions:</strong><br>
                                        <span id="file-dimensions" class="text-muted"></span>
                                    </div>
                                    <div class="col-md-3">
                                        <strong>Type:</strong><br>
                                        <span id="file-type" class="text-muted"></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Form Actions -->
                    <div class="row">
                        <div class="col-12">
                            <hr>
                            <div class="d-flex justify-content-between">
                                <div>
                                    <a href="{{ route('admin.galleries.index') }}" class="btn btn-outline-secondary">
                                        <i class="fas fa-times me-1"></i>Cancel
                                    </a>
                                </div>
                                <div>
                                    <button type="button" class="btn btn-outline-primary me-2" onclick="previewGallery()">
                                        <i class="fas fa-eye me-1"></i>Preview
                                    </button>
                                    <button type="submit" class="btn btn-success" id="submitBtn">
                                        <i class="fas fa-save me-1"></i>Create Gallery
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    </div>
</div>

<!-- Preview Modal -->
<div class="modal fade" id="previewModal" tabindex="-1">
    <div class="modal-dialog modal-lg">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title">
                    <i class="fas fa-eye me-2"></i>Gallery Preview
                </h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body">
                <div class="text-center mb-3">
                    <img id="modal-preview-image" src="" alt="Preview" class="img-fluid rounded shadow" style="max-height: 400px;">
                </div>
                <div class="row">
                    <div class="col-md-12">
                        <h4 id="modal-title" class="text-primary"></h4>
                        <p id="modal-description" class="text-muted"></p>
                        <hr>
                        <div class="row text-center">
                            <div class="col-3">
                                <i class="fas fa-file me-1"></i>
                                <span id="modal-file-name"></span>
                            </div>
                            <div class="col-3">
                                <i class="fas fa-weight me-1"></i>
                                <span id="modal-file-size"></span>
                            </div>
                            <div class="col-3">
                                <i class="fas fa-expand-arrows-alt me-1"></i>
                                <span id="modal-dimensions"></span>
                            </div>
                            <div class="col-3">
                                <i class="fas fa-image me-1"></i>
                                <span id="modal-file-type"></span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                <button type="button" class="btn btn-success" onclick="$('#previewModal').modal('hide'); $('form').submit();">
                    <i class="fas fa-save me-1"></i>Create Gallery
                </button>
            </div>
        </div>
    </div>
</div>
@endsection

@section('extra-css')
<style>
    .upload-area {
        transition: all 0.3s ease;
        background-color: #f8f9fa;
    }
    
    .upload-area:hover {
        background-color: #e9ecef;
        border-color: #007bff !important;
    }
    
    .upload-area.dragover {
        background-color: #cce5ff;
        border-color: #007bff !important;
    }
    
    .form-control:focus {
        border-color: #80bdff;
        box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
    }
    
    .btn {
        border-radius: 0.375rem;
    }
    
    .card {
        border: none;
        border-radius: 0.5rem;
    }
    
    .alert {
        border-radius: 0.5rem;
    }
    
    #image-info {
        animation: fadeIn 0.5s ease-in;
    }
    
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(-10px); }
        to { opacity: 1; transform: translateY(0); }
    }
</style>
@endsection

@section('extra-js')
<script>
$(document).ready(function() {
    const imageInput = $('#image');
    const uploadArea = $('.upload-area');
    const uploadPlaceholder = $('.upload-placeholder');
    const uploadPreview = $('.upload-preview');
    const previewImage = $('#preview-image');
    const imageInfo = $('#image-info');
    
    // File input change event
    imageInput.change(function() {
        handleFileSelect(this.files[0]);
    });
    
    // Drag and drop functionality
    uploadArea.on('dragover', function(e) {
        e.preventDefault();
        $(this).addClass('dragover');
    });
    
    uploadArea.on('dragleave', function(e) {
        e.preventDefault();
        $(this).removeClass('dragover');
    });
    
    uploadArea.on('drop', function(e) {
        e.preventDefault();
        $(this).removeClass('dragover');
        
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                imageInput[0].files = files;
                handleFileSelect(file);
            } else {
                alert('Please select a valid image file.');
            }
        }
    });
    
    // Form validation
    $('form').on('submit', function(e) {
        const title = $('#title').val().trim();
        const image = imageInput[0].files.length;
        
        if (!title) {
            e.preventDefault();
            alert('Please enter a gallery title.');
            $('#title').focus();
            return false;
        }
        
        if (!image) {
            e.preventDefault();
            alert('Please select an image file.');
            return false;
        }
        
        // Show loading state
        $('#submitBtn').prop('disabled', true).html('<i class="fas fa-spinner fa-spin me-1"></i>Creating...');
    });
    
    function handleFileSelect(file) {
        if (!file) return;
        
        // Validate file type
        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file.');
            clearImage();
            return;
        }
        
        // Validate file size (5MB = 5242880 bytes)
        if (file.size > 5242880) {
            alert('File size must be less than 5MB.');
            clearImage();
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            // Show preview
            previewImage.attr('src', e.target.result);
            uploadPlaceholder.hide();
            uploadPreview.show();
            
            // Get image dimensions
            const img = new Image();
            img.onload = function() {
                updateImageInfo(file, img.width, img.height);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
    
    function updateImageInfo(file, width, height) {
        $('#file-name').text(file.name);
        $('#file-size').text(formatBytes(file.size));
        $('#file-dimensions').text(`${width} × ${height}`);
        $('#file-type').text(file.type);
        
        imageInfo.show();
    }
    
    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }
});

function clearImage() {
    $('#image').val('');
    $('.upload-placeholder').show();
    $('.upload-preview').hide();
    $('#image-info').hide();
}

function previewGallery() {
    const title = $('#title').val().trim();
    const description = $('#description').val().trim();
    const imageFile = $('#image')[0].files[0];
    
    if (!title) {
        alert('Please enter a gallery title.');
        $('#title').focus();
        return;
    }
    
    if (!imageFile) {
        alert('Please select an image file.');
        return;
    }
    
    // Update modal content
    $('#modal-title').text(title);
    $('#modal-description').text(description || 'No description provided.');
    $('#modal-preview-image').attr('src', $('#preview-image').attr('src'));
    $('#modal-file-name').text($('#file-name').text());
    $('#modal-file-size').text($('#file-size').text());
    $('#modal-dimensions').text($('#file-dimensions').text());
    $('#modal-file-type').text($('#file-type').text());
    
    // Show modal
    $('#previewModal').modal('show');
}
</script>
@endsection