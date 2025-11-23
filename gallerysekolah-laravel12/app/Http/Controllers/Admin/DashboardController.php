<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Gallery;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * Display the admin dashboard with statistics
     */
    public function index()
    {
        $stats = [
            'total_galleries' => Gallery::count(),
            'active_galleries' => Gallery::where('is_active', true)->count(),
            'inactive_galleries' => Gallery::where('is_active', false)->count(),
            'total_users' => User::count(),
            'admin_users' => User::where('is_admin', true)->count(),
            'regular_users' => User::where('is_admin', false)->count(),
            'recent_galleries' => Gallery::latest()->take(5)->get(),
            'total_storage' => $this->getTotalStorageUsage(),
            'today_galleries' => Gallery::whereDate('created_at', today())->count(),
            'this_week_galleries' => Gallery::whereBetween('created_at', [now()->startOfWeek(), now()->endOfWeek()])->count(),
            'this_month_galleries' => Gallery::whereMonth('created_at', now()->month)
                                            ->whereYear('created_at', now()->year)
                                            ->count(),
        ];

        // Get monthly gallery creation stats for chart
        $monthlyStats = Gallery::select(
            DB::raw('YEAR(created_at) as year'),
            DB::raw('MONTH(created_at) as month'),
            DB::raw('COUNT(*) as count')
        )
        ->where('created_at', '>=', now()->subMonths(12))
        ->groupBy('year', 'month')
        ->orderBy('year', 'asc')
        ->orderBy('month', 'asc')
        ->get();

        // Format monthly stats for chart
        $chartData = [];
        for ($i = 11; $i >= 0; $i--) {
            $date = now()->subMonths($i);
            $monthData = $monthlyStats->where('year', $date->year)->where('month', $date->month)->first();
            
            $chartData[] = [
                'month' => $date->format('M Y'),
                'count' => $monthData ? $monthData->count : 0
            ];
        }

        $stats['chart_data'] = $chartData;

        return view('admin.dashboard', compact('stats'));
    }

    /**
     * Get total storage usage in bytes
     */
    private function getTotalStorageUsage()
    {
        $totalSize = Gallery::sum('file_size');
        return $this->formatBytes($totalSize);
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

    /**
     * Get dashboard analytics data for AJAX requests
     */
    public function getAnalytics()
    {
        $data = [
            'galleries_by_status' => [
                'active' => Gallery::where('is_active', true)->count(),
                'inactive' => Gallery::where('is_active', false)->count(),
            ],
            'galleries_by_month' => Gallery::select(
                DB::raw('DATE_FORMAT(created_at, "%Y-%m") as month'),
                DB::raw('COUNT(*) as count')
            )
            ->where('created_at', '>=', now()->subMonths(6))
            ->groupBy('month')
            ->orderBy('month')
            ->get(),
            
            'recent_activity' => Gallery::with('user')
                ->latest()
                ->take(10)
                ->get()
                ->map(function($gallery) {
                    return [
                        'id' => $gallery->id,
                        'title' => $gallery->title,
                        'action' => 'created',
                        'created_at' => $gallery->created_at->diffForHumans(),
                        'user' => 'Admin' // Since we don't have user relationship yet
                    ];
                }),
        ];

        return response()->json([
            'success' => true,
            'data' => $data
        ]);
    }

    /**
     * Get quick stats for dashboard widgets
     */
    public function getQuickStats()
    {
        $today = now()->toDateString();
        $yesterday = now()->subDay()->toDateString();

        $todayGalleries = Gallery::whereDate('created_at', $today)->count();
        $yesterdayGalleries = Gallery::whereDate('created_at', $yesterday)->count();

        // Calculate percentage change
        $galleryGrowth = $yesterdayGalleries > 0 
            ? round((($todayGalleries - $yesterdayGalleries) / $yesterdayGalleries) * 100, 1)
            : ($todayGalleries > 0 ? 100 : 0);

        return response()->json([
            'success' => true,
            'data' => [
                'total_galleries' => Gallery::count(),
                'active_galleries' => Gallery::where('is_active', true)->count(),
                'today_galleries' => $todayGalleries,
                'gallery_growth' => $galleryGrowth,
                'storage_usage' => $this->getTotalStorageUsage(),
                'total_users' => User::count(),
            ]
        ]);
    }
}