<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\GalleryControllerApi;
use App\Http\Controllers\Api\AuthController;

// Public routes - NO AUTH REQUIRED
Route::post('/login', [AuthController::class, 'login']);

// Public gallery routes - untuk halaman gallery.html
// Public gallery routes
Route::prefix('gallery')->group(function () {
    Route::get('/published', [GalleryControllerApi::class, 'publicIndex']);
    Route::get('/categories', [GalleryControllerApi::class, 'categories']);
    Route::get('/gallery/published', [GalleryControllerApi::class, 'getpublished']);

});

// Protected routes - NEED AUTH TOKEN
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    // Admin only routes - NEED AUTH + ADMIN
    Route::middleware('admin')->group(function () {
        // Gallery management untuk admin panel
        Route::get('/gallery', [GalleryControllerApi::class, 'index']); // Get all (published + draft)
        Route::post('/gallery', [GalleryControllerApi::class, 'store']); // Create
        Route::get('/gallery/{gallery}', [GalleryControllerApi::class, 'show']); // Get single
        Route::put('/gallery/{gallery}', [GalleryControllerApi::class, 'update']); // Update
        Route::delete('/gallery/{gallery}', [GalleryControllerApi::class, 'destroy']); // Delete
        Route::get('/gallery/stats/overview', [GalleryControllerApi::class, 'statistics']); // Stats
    });
});
