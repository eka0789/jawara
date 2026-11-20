<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\BusinessCategory;
use App\Models\BusinessLocation;
use App\Models\BusinessProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Public business discovery (FR-4). Only published profiles are exposed.
 * Personal contact details are never exposed without consent: only the
 * explicit public_* fields are returned (spec Phase 04).
 */
class DirectoryController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json(['data' => BusinessCategory::orderBy('name')->get(['id', 'name', 'slug'])]);
    }

    public function locations(): JsonResponse
    {
        return response()->json(['data' => BusinessLocation::orderBy('name')->get(['id', 'name', 'slug', 'city', 'province'])]);
    }

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:120'],
            'category' => ['nullable', 'string', 'max:140'],
            'location' => ['nullable', 'string', 'max:140'],
            'verified' => ['nullable', 'in:1,true'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = BusinessProfile::query()
            ->published()
            ->with(['category:id,name,slug', 'location:id,name,slug,city']);

        if (! empty($validated['q'])) {
            $term = '%'.$validated['q'].'%';
            // SearchService abstraction point (AD-10) — DB search for MVP.
            $query->where(function ($q) use ($term) {
                $q->where('display_name', 'like', $term)
                    ->orWhere('description', 'like', $term);
            });
        }

        if (! empty($validated['category'])) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $validated['category']));
        }

        if (! empty($validated['location'])) {
            $query->whereHas('location', fn ($q) => $q->where('slug', $validated['location']));
        }

        if (! empty($validated['verified'])) {
            $query->where('verification_status', 'verified');
        }

        $profiles = $query->orderBy('display_name')
            ->paginate($validated['per_page'] ?? 12)
            ->withQueryString();

        return response()->json([
            'data' => collect($profiles->items())->map(fn ($p) => [
                'id' => $p->id,
                'slug' => $p->slug,
                'display_name' => $p->display_name,
                'description' => str($p->description)->limit(160),
                'logo_path' => $p->logo_path,
                'verification_status' => $p->verification_status,
                'category' => $p->category?->name,
                'location' => $p->location?->city ?? $p->location?->name,
            ]),
            'meta' => [
                'current_page' => $profiles->currentPage(),
                'last_page' => $profiles->lastPage(),
                'per_page' => $profiles->perPage(),
                'total' => $profiles->total(),
            ],
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $profile = BusinessProfile::query()
            ->published()
            ->with(['category:id,name,slug', 'location:id,name,slug,city'])
            ->where('slug', $slug)
            ->firstOrFail();

        return response()->json([
            'data' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'display_name' => $profile->display_name,
                'description' => $profile->description,
                'logo_path' => $profile->logo_path,
                'website_url' => $profile->website_url,
                'public_email' => $profile->public_email,
                'public_phone' => $profile->public_phone,
                'full_address' => $profile->full_address,
                'verification_status' => $profile->verification_status,
                'category' => $profile->category?->name,
                'location' => $profile->location?->city ?? $profile->location?->name,
                'updated_at' => $profile->updated_at?->toIso8601String(),
            ],
        ]);
    }

    public function autocomplete(Request $request): JsonResponse
    {
        $term = $request->validate(['q' => ['required', 'string', 'max:120']])['q'];
        $term = '%'.$term.'%';

        return response()->json([
            'data' => BusinessProfile::query()
                ->published()
                ->where('display_name', 'like', $term)
                ->limit(8)
                ->get(['id', 'slug', 'display_name']),
        ]);
    }
}
