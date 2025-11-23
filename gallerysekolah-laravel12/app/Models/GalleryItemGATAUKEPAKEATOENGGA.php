<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Support\Facades\Storage;

class GalleryItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'category',
        'image_path',
        'image_name',
        'status',
        'event_date',
        'sort_order'
    ];

    protected $casts = [
        'event_date' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    protected $appends = ['image_url', 'formatted_date'];

    // Accessor untuk URL gambar
    public function getImageUrlAttribute()
    {
        if ($this->image_path && Storage::disk('public')->exists($this->image_path)) {
            return Storage::disk('public')->url($this->image_path);
        }
        return asset('images/placeholder.jpg');
    }

    // Accessor untuk tanggal yang diformat
    public function getFormattedDateAttribute()
    {
        return $this->event_date->format('d M Y');
    }

    // Scope untuk filter berdasarkan kategori
    public function scopeByCategory($query, $category)
    {
        if ($category && $category !== 'all') {
            return $query->where('category', $category);
        }
        return $query;
    }

    // Scope untuk status published
    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    // Scope untuk sorting
    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('created_at', 'desc');
    }

    // Method untuk menghapus file gambar
    public function deleteImage()
    {
        if ($this->image_path && Storage::disk('public')->exists($this->image_path)) {
            Storage::disk('public')->delete($this->image_path);
        }
    }

    // Boot method untuk auto delete image
    protected static function boot()
    {
        parent::boot();

        static::deleting(function ($model) {
            $model->deleteImage();
        });
    }

    // Konstanta untuk kategori
    public const CATEGORIES = [
        'akademik' => 'Akademik',
        'ekstrakurikuler' => 'Ekstrakurikuler',
        'olahraga' => 'Olahraga',
        'seni' => 'Seni & Budaya',
        'teknologi' => 'Teknologi',
        'prestasi' => 'Prestasi',
        'pembelajaran' => 'Pembelajaran',
        'fasilitas' => 'Fasilitas'
    ];

    // Konstanta untuk status
    public const STATUSES = [
        'draft' => 'Draft',
        'published' => 'Published'
    ];
}
