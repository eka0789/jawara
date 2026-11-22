<?php

namespace App\Domain\AI\Services;

use App\Domain\AI\Exceptions\AiQuotaExceededException;
use App\Domain\AI\Support\AiResult;
use App\Models\AiUsage;
use App\Models\Organization;
use App\Models\User;

/**
 * Daily per-organization AI allowances (Tier 5). The ai_usage ledger is the
 * source of truth: quota checks count today's successful generations for the
 * organization + feature against config('jawara.ai.quotas'). A feature with
 * quota 0 (or missing from config) is disabled regardless of provider state.
 */
final class AiQuotaService
{
    public const FEATURES = ['assistant', 'rfq_draft', 'product_description', 'quotation_comparison'];

    /** Whether the AI subsystem is wired to a real provider. */
    public static function providerEnabled(): bool
    {
        return (string) config('jawara.ai.driver') !== 'null'
            && (string) config('jawara.ai.key') !== '';
    }

    public static function featureEnabled(string $feature): bool
    {
        return self::providerEnabled() && self::dailyQuota($feature) > 0;
    }

    public static function dailyQuota(string $feature): int
    {
        return (int) config("jawara.ai.quotas.{$feature}", 0);
    }

    public function remainingToday(string $organizationId, string $feature): int
    {
        return max(0, self::dailyQuota($feature) - $this->usedToday($organizationId, $feature));
    }

    /**
     * @throws AiQuotaExceededException when today's allowance is exhausted
     */
    public function assertWithinQuota(string $organizationId, string $feature): void
    {
        if ($this->remainingToday($organizationId, $feature) <= 0) {
            throw new AiQuotaExceededException(
                "Kuota harian fitur AI \"{$feature}\" untuk organisasi ini sudah habis. Coba lagi besok."
            );
        }
    }

    /**
     * Records one successful generation in the immutable usage ledger.
     */
    public function record(Organization $organization, User $user, string $feature, AiResult $result): AiUsage
    {
        return AiUsage::create([
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'feature' => $feature,
            'model' => $result->model,
            'input_tokens' => $result->inputTokens,
            'output_tokens' => $result->outputTokens,
        ]);
    }

    private function usedToday(string $organizationId, string $feature): int
    {
        // Application clock (not DB CURDATE()) — portable across MariaDB and
        // the sqlite test connection.
        return AiUsage::query()
            ->where('organization_id', $organizationId)
            ->where('feature', $feature)
            ->where('created_at', '>=', now()->startOfDay())
            ->count();
    }
}
