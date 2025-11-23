<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Gallery;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class GalleryController extends Controller
{
    /**
     * Display a listing of galleries
     */
    public function index(Request $request)
    {
        $query = Gallery::query();

        // Search functionality
        if ($request->filled('search')) {
            $search = $request->get('search');
            $query->where(function($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        // Filter by status
        if ($request->filled('status')) {
            $status = $request->get('status');
            if ($status === 'active') {
                $query->where('is_active', true);
            } elseif ($status === 'inactive') {
                $query->where('is_active', false);
            }
        }

        // Sort by
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');

        $allowedSortFields = ['created_at', 'title', 'file_size', 'updated_at'];
        if (in_array($sortBy, $allowedSortFields)) {
            $query->orderBy($sortBy, $sortOrder);
        } else {
            $query->latest();
        }

        $galleries = $query->paginate(12)->appends($request->query());

        return view('admin.galleries.index', compact('galleries'));
    }

    /**
     * Show the form for creating a new gallery
     */
    public function create()
    {
        return view('admin.galleries.create');
    }

    /**
     * Store a newly created gallery in storage
     */
    public function store(Request $request)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'image' => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:5120', // 5MB max
        ], [
            'title.required' => 'The title field is required.',
            'image.required' => 'Please select an image file.',
            'image.image' => 'The file must be an image.',
            'image.mimes' => 'The image must be a file of type: jpeg, png, jpg, gif, webp.',
            'image.max' => 'The image may not be greater than 5MB.',
        ]);

        try {
            $image = $request->file('image');
            $imageName = time() . '_' . Str::random(10) . '.' . $image->getClientOriginalExtension();
            $imagePath = $image->storeAs('galleries', $imageName, 'public');

            Gallery::create([
                'title' => $request->title,
                'description' => $request->description,
                'image_path' => $imagePath,
                'image_name' => $imageName,
                'file_size' => $image->getSize(),
                'mime_type' => $image->getMimeType(),
                'is_active' => true,
            ]);

            return redirect()->route('admin.galleries.index')
                ->with('success', 'Gallery created successfully!');

        } catch (\Exception $e) {
            return back()->withInput()
                ->with('error', 'Error creating gallery: ' . $e->getMessage());
        }
    }

    /**
     * Display the specified gallery
     */
    public function show(Gallery $gallery)
    {
        return view('admin.galleries.show', compact('gallery'));
    }

    /**
     * Show the form for editing the specified gallery
     */
    public function edit(Gallery $gallery)
    {
        return view('admin.galleries.edit', compact('gallery'));
    }

    /**
     * Update the specified gallery in storage
     */
    public function update(Request $request, Gallery $gallery)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'is_active' => 'nullable|boolean',
        ], [
            'title.required' => 'The title field is required.',
            'image.image' => 'The file must be an image.',
            'image.mimes' => 'The image must be a file of type: jpeg, png, jpg, gif, webp.',
            'image.max' => 'The image may not be greater than 5MB.',
        ]);

        try {
            $data = [
                'title' => $request->title,
                'description' => $request->description,
                'is_active' => $request->has('is_active'),
            ];

            // Handle image upload if new image is provided
            if ($request->hasFile('image')) {
                // Delete old image
                if (Storage::disk('public')->exists($gallery->image_path)) {
                    Storage::disk('public')->delete($gallery->image_path);
                }

                // Upload new image
                $image = $request->file('image');
                $imageName = time() . '_' . Str::random(10) . '.' . $image->getClientOriginalExtension();
                $imagePath = $image->storeAs('galleries', $imageName, 'public');

                $data = array_merge($data, [
                    'image_path' => $imagePath,
                    'image_name' => $imageName,
                    'file_size' => $image->getSize(),
                    'mime_type' => $image->getMimeType(),
                ]);
            }

            $gallery->update($data);

            return redirect()->route('admin.galleries.index')
                ->with('success', 'Gallery updated successfully!');

        } catch (\Exception $e) {
            return back()->withInput()
                ->with('error', 'Error updating gallery: ' . $e->getMessage());
        }
    }

    /**
     * Remove the specified gallery from storage
     */
    public function destroy(Gallery $gallery)
    {
        try {
            // Delete image file
            if (Storage::disk('public')->exists($gallery->image_path)) {
                Storage::disk('public')->delete($gallery->image_path);
            }

            $gallery->delete();

            return redirect()->route('admin.galleries.index')
                ->with('success', 'Gallery deleted successfully!');

        } catch (\Exception $e) {
            return back()->with('error', 'Error deleting gallery: ' . $e->getMessage());
        }
    }

    /**
     * Toggle gallery status via AJAX
     */
    public function toggleStatus(Gallery $gallery)
    {
        try {
            $gallery->update(['is_active' => !$gallery->is_active]);

            return response()->json([
                'success' => true,
                'message' => 'Gallery status updated successfully!',
                'is_active' => $gallery->is_active
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error updating gallery status: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Bulk actions for multiple galleries
     */
    public function bulkAction(Request $request)
    {
        $request->validate([
            'action' => 'required|in:activate,deactivate,delete',
            'gallery_ids' => 'required|array|min:1',
            'gallery_ids.*' => 'exists:galleries,id'
        ]);

        $galleryIds = $request->gallery_ids;
        $action = $request->action;

        try {
            switch ($action) {
                case 'activate':
                    Gallery::whereIn('id', $galleryIds)->update(['is_active' => true]);
                    $message = 'Selected galleries have been activated.';
                    break;

                case 'deactivate':
                    Gallery::whereIn('id', $galleryIds)->update(['is_active' => false]);
                    $message = 'Selected galleries have been deactivated.';
                    break;

                case 'delete':
                    $galleries = Gallery::whereIn('id', $galleryIds)->get();

                    foreach ($galleries as $gallery) {
                        // Delete image files
                        if (Storage::disk('public')->exists($gallery->image_path)) {
                            Storage::disk('public')->delete($gallery->image_path);
                        }
                        $gallery->delete();
                    }

                    $message = 'Selected galleries have been deleted.';
                    break;
            }

            if ($request->expectsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => $message
                ]);
            }

            return redirect()->route('admin.galleries.index')->with('success', $message);

        } catch (\Exception $e) {
            if ($request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Error performing bulk action: ' . $e->getMessage()
                ], 500);
            }

            return back()->with('error', 'Error performing bulk action: ' . $e->getMessage());
        }
    }

    /**
     * Get gallery statistics for admin
     */
    public function getStats()
    {
        $stats = [
            'total' => Gallery::count(),
            'active' => Gallery::where('is_active', true)->count(),
            'inactive' => Gallery::where('is_active', false)->count(),
            'total_size' => Gallery::sum('file_size'),
            'average_size' => Gallery::avg('file_size'),
            'recent_count' => Gallery::where('created_at', '>=', now()->subDays(7))->count(),
        ];

        // Format file sizes
        $stats['total_size_formatted'] = $this->formatBytes($stats['total_size']);
        $stats['average_size_formatted'] = $this->formatBytes($stats['average_size'] ?: 0);

        return response()->json([
            'success' => true,
            'data' => $stats
        ]);
    }

    /**
     * Format bytes to human readable format
     */
    private function formatBytes($size, $precision = 2)
    {
        if ($size == 0) return '0 B';

        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        $base = log($size, 1024);

        return round(pow(1024, $base - floor($base)), $precision) . ' ' . $units[floor($base)];
    }
}
