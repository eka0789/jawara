<?php

namespace Tests\Unit\Domain\AI;

use App\Domain\AI\Support\VectorMath;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class VectorMathTest extends TestCase
{
    public function test_identical_vectors_have_similarity_one(): void
    {
        $this->assertEqualsWithDelta(1.0, VectorMath::cosine([1.0, 2.0, 3.0], [1.0, 2.0, 3.0]), 1e-9);
    }

    public function test_orthogonal_vectors_have_similarity_zero(): void
    {
        $this->assertEqualsWithDelta(0.0, VectorMath::cosine([1.0, 0.0], [0.0, 1.0]), 1e-9);
    }

    public function test_opposite_vectors_have_similarity_minus_one(): void
    {
        $this->assertEqualsWithDelta(-1.0, VectorMath::cosine([1.0, 0.0], [-1.0, 0.0]), 1e-9);
    }

    public function test_close_direction_scores_higher_than_far_direction(): void
    {
        $query = [1.0, 0.0];

        $close = VectorMath::cosine($query, [1.0, 0.1]);
        $far = VectorMath::cosine($query, [0.1, 1.0]);

        $this->assertGreaterThan($far, $close);
    }

    public function test_zero_vector_has_similarity_zero(): void
    {
        $this->assertSame(0.0, VectorMath::cosine([0.0, 0.0], [1.0, 1.0]));
    }

    public function test_rejects_mismatched_lengths(): void
    {
        $this->expectException(InvalidArgumentException::class);

        VectorMath::cosine([1.0], [1.0, 2.0]);
    }
}
