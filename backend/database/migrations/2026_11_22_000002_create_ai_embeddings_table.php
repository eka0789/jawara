<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Tier 5: semantic search embeddings for published catalog & directory
// entries. Vectors are stored as JSON arrays (portable across MariaDB/SQLite;
// cosine similarity is computed in PHP at current platform scale). One row
// per entity, upserted by jawara:ai-index-embeddings.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_embeddings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('entity_type', 40);         // product|business_profile
            $table->uuid('entity_id');
            $table->longText('embedding');             // JSON array of floats
            $table->string('model', 60);
            $table->unsignedSmallInteger('dimensions');
            $table->timestamps();
            $table->unique(['entity_type', 'entity_id']);
            $table->index('entity_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_embeddings');
    }
};
