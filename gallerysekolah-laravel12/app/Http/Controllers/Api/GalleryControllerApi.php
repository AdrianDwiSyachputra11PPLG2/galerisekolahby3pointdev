<?php
// app/Http/Controllers/Api/GalleryControllerApi.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Gallery;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class GalleryControllerApi extends Controller
{
    /**
     * Display a listing of all gallery items (for admin)
     */
    public function index()
    {
        try {
            $galleries = Gallery::orderBy('date', 'desc')
                               ->orderBy('created_at', 'desc')
                               ->get();

            Log::info('Admin gallery fetch', ['count' => $galleries->count()]);

            return response()->json([
                'success' => true,
                'data' => $galleries
            ], 200);

        } catch (\Exception $e) {
            Log::error('Gallery fetch error', ['error' => $e->getMessage()]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch gallery items',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Display published gallery items (for public)
     * INI YANG DIPANGGIL OLEH gallery.html
     */
 public function publicIndex(Request $request)
{
    try {
        $category = $request->query('category', 'all');

        // ✅ Query manual
        $query = Gallery::where('status', 'published');

        if ($category && $category !== 'all') {
            $query->where('category', $category);
        }

        $galleries = $query->orderBy('date', 'desc')
                          ->orderBy('created_at', 'desc')
                          ->get();

        Log::info('Public gallery fetch', [
            'category' => $category,
            'count' => $galleries->count()
        ]);

        return response()->json([
            'success' => true,
            'data' => $galleries, // image_url sudah include otomatis!
        ], 200);

    } catch (\Exception $e) {
        Log::error('Public gallery fetch error', ['error' => $e->getMessage()]);

        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch gallery items',
            'error' => $e->getMessage()
        ], 500);
    }
}
  /**
     * Store a newly created gallery item
     */
   public function store(Request $request)
{
    $validator = Validator::make($request->all(), [
        'title' => 'required|string|max:255',
        'description' => 'required|string',
        'category' => 'required|in:pembelajaran,ekstrakurikuler,prestasi,fasilitas,kegiatan',
        'photo' => 'required|image|mimes:jpeg,png,jpg,gif|max:10000',
        'date' => 'required|date',
        'status' => 'required|in:published,draft'
    ]);

    if ($validator->fails()) {
        return response()->json([
            'success' => false,
            'message' => 'Validation error',
            'errors' => $validator->errors()
        ], 422);
    }

    try {
        $data = $validator->validated();

        // Handle photo upload
        if ($request->hasFile('photo')) {
            $photo = $request->file('photo');

            // Validasi tambahan
            if (!$photo->isValid()) {
                throw new \Exception('File upload tidak valid');
            }

            // Generate filename unik
            $originalName = pathinfo($photo->getClientOriginalName(), PATHINFO_FILENAME);
            $extension = $photo->getClientOriginalExtension();
            $filename = time() . '_' . uniqid() . '.' . $extension;

            // ✅ SIMPAN KE storage/app/public/gallery
            $path = $photo->storeAs('gallery', $filename, 'public');

            // ✅ Set path ke database (format: gallery/filename.jpg)
            $data['photo'] = $path;

            Log::info('Photo uploaded', [
                'original_name' => $photo->getClientOriginalName(),
                'saved_name' => $filename,
                'path' => $path,
                'full_url' => asset('storage/' . $path)
            ]);
        }

        // Set sort order
        $maxOrder = Gallery::max('sort_order') ?? 0;
        $data['sort_order'] = $maxOrder + 1;

        $gallery = Gallery::create($data);

        Log::info('Gallery created', [
            'id' => $gallery->id,
            'title' => $gallery->title,
            'status' => $gallery->status,
            'image_url' => $gallery->image_url
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Gallery item created successfully',
            'data' => $gallery
        ], 201);

    } catch (\Exception $e) {
        Log::error('Gallery create error', ['error' => $e->getMessage()]);

        return response()->json([
            'success' => false,
            'message' => 'Failed to create gallery item',
            'error' => $e->getMessage()
        ], 500);
    }
}
    /**
     * Display the specified gallery item
     */
    public function show(Gallery $gallery)
    {
        try {
            return response()->json([
                'success' => true,
                'data' => $gallery
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Gallery item not found',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    /**
     * Update the specified gallery item
     */
    public function update(Request $request, Gallery $gallery)
{
    $validator = Validator::make($request->all(), [
        'title' => 'sometimes|required|string|max:255',
        'description' => 'sometimes|required|string',
        'category' => 'sometimes|required|in:pembelajaran,ekstrakurikuler,prestasi,fasilitas,kegiatan',
        'photo' => 'sometimes|image|mimes:jpeg,png,jpg,gif|max:10000',
        'date' => 'sometimes|required|date',
        'status' => 'sometimes|required|in:published,draft'
    ]);

    if ($validator->fails()) {
        return response()->json([
            'success' => false,
            'message' => 'Validation error',
            'errors' => $validator->errors()
        ], 422);
    }

    try {
        $data = $validator->validated();
        $oldPhoto = $gallery->photo;

        // Handle photo upload if new photo is provided
        if ($request->hasFile('photo')) {
            $photo = $request->file('photo');

            if (!$photo->isValid()) {
                throw new \Exception('File upload tidak valid');
            }

            // Generate filename
            $originalName = pathinfo($photo->getClientOriginalName(), PATHINFO_FILENAME);
            $extension = $photo->getClientOriginalExtension();
            $filename = time() . '_' . uniqid() . '.' . $extension;

            // ✅ SIMPAN KE storage/app/public/gallery
            $path = $photo->storeAs('gallery', $filename, 'public');
            $data['photo'] = $path;

            // ✅ HAPUS foto lama
            if ($oldPhoto && Storage::disk('public')->exists($oldPhoto)) {
                Storage::disk('public')->delete($oldPhoto);
            }

            Log::info('Photo updated', [
                'old_photo' => $oldPhoto,
                'new_photo' => $path
            ]);
        }

        $gallery->update($data);

        Log::info('Gallery updated', [
            'id' => $gallery->id,
            'title' => $gallery->title,
            'image_url' => $gallery->image_url
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Gallery item updated successfully',
            'data' => $gallery->fresh()
        ], 200);

    } catch (\Exception $e) {
        Log::error('Gallery update error', ['error' => $e->getMessage()]);

        return response()->json([
            'success' => false,
            'message' => 'Failed to update gallery item',
            'error' => $e->getMessage()
        ], 500);
    }
}
    /**
     * Remove the specified gallery item
     */
    public function destroy(Gallery $gallery)
    {
        try {
            $photo = $gallery->photo;
            $galleryId = $gallery->id;

            $gallery->delete();

            // Delete photo file dari storage/app/public
            if ($photo && Storage::disk('public')->exists($photo)) {
                Storage::disk('public')->delete($photo);
            }

            // Delete photo file dari public/storage
            $publicPath = public_path('storage/' . $photo);
            if (file_exists($publicPath)) {
                unlink($publicPath);
            }

            Log::info('Gallery deleted', ['id' => $galleryId]);

            return response()->json([
                'success' => true,
                'message' => 'Gallery item deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            Log::error('Gallery delete error', ['error' => $e->getMessage()]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to delete gallery item',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get gallery statistics
     */
    public function statistics()
    {
        try {
            $stats = [
                'total' => Gallery::count(),
                'published' => Gallery::where('status', 'published')->count(),
                'draft' => Gallery::where('status', 'draft')->count(),
                'by_category' => [
                    'pembelajaran' => Gallery::where('category', 'pembelajaran')->count(),
                    'ekstrakurikuler' => Gallery::where('category', 'ekstrakurikuler')->count(),
                    'prestasi' => Gallery::where('category', 'prestasi')->count(),
                    'fasilitas' => Gallery::where('category', 'fasilitas')->count(),
                    'kegiatan' => Gallery::where('category', 'kegiatan')->count(),
                ]
            ];

            return response()->json([
                'success' => true,
                'data' => $stats
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch statistics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get available categories
     */
    public function categories()
    {
        return response()->json([
            'success' => true,
            'data' => [
                ['value' => 'pembelajaran', 'label' => '📚 Pembelajaran'],
                ['value' => 'ekstrakurikuler', 'label' => '🎯 Ekstrakurikuler'],
                ['value' => 'prestasi', 'label' => '🏆 Prestasi'],
                ['value' => 'fasilitas', 'label' => '🏢 Fasilitas'],
                ['value' => 'kegiatan', 'label' => '🎉 Kegiatan'],
            ]
        ]);
    }

    /**
     * Bulk update status
     */
    public function bulkUpdateStatus(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'ids' => 'required|array',
            'ids.*' => 'exists:galleries,id',
            'status' => 'required|in:published,draft'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            Gallery::whereIn('id', $request->ids)
                   ->update(['status' => $request->status]);

            Log::info('Bulk status update', [
                'ids' => $request->ids,
                'status' => $request->status
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Status updated successfully'
            ], 200);

        } catch (\Exception $e) {
            Log::error('Bulk update error', ['error' => $e->getMessage()]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to update status',
                'error' => $e->getMessage()
            ], 500);

        }
    }
    public function getPublished()
{
    $data = Gallery::where('status', 'published')->latest()->get();

    return response()->json([
        'success' => true,
        'data' => $data
    ]);
}

}
