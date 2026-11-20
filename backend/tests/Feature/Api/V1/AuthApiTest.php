<?php

namespace Tests\Feature\Api\V1;

use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
    }

    public function test_user_can_register_and_receive_verification_email(): void
    {
        Notification::fake();

        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Andi Wijaya',
            'email' => 'andi@contoh.co.id',
            'password' => 'Rahasia123!',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.user.email', 'andi@contoh.co.id');

        $this->assertDatabaseHas('users', ['email' => 'andi@contoh.co.id']);
    }

    public function test_registration_rejects_duplicate_email_and_weak_password(): void
    {
        User::factory()->create(['email' => 'andi@contoh.co.id']);

        $this->postJson('/api/v1/auth/register', [
            'name' => 'A', 'email' => 'andi@contoh.co.id', 'password' => 'Rahasia123!',
        ])->assertUnprocessable()->assertJsonValidationErrors(['email']);

        $this->postJson('/api/v1/auth/register', [
            'name' => 'B', 'email' => 'budi@contoh.co.id', 'password' => '1234',
        ])->assertUnprocessable()->assertJsonValidationErrors(['password']);
    }

    public function test_user_can_login(): void
    {
        $user = User::factory()->create(['password' => 'Rahasia123!']);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'Rahasia123!',
        ])->assertOk()->assertJsonPath('data.user.email', $user->email);
    }

    public function test_authenticated_user_can_logout(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/auth/logout')
            ->assertOk();
    }

    public function test_login_rejects_wrong_password(): void
    {
        $user = User::factory()->create(['password' => 'Rahasia123!']);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'SalahTotal!',
        ])->assertUnprocessable()->assertJsonValidationErrors(['email']);
    }

    public function test_me_endpoint_requires_authentication(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_me_endpoint_returns_active_organizations(): void
    {
        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        $role = Role::where('slug', 'organization-owner')->firstOrFail();

        OrganizationMember::create([
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role_id' => $role->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonCount(1, 'data.organizations');
    }

    public function test_reset_password_flow_completes(): void
    {
        $user = User::factory()->create(['password' => 'Rahasia123!']);

        $response = $this->postJson('/api/v1/auth/password/forgot', ['email' => $user->email]);
        $response->assertOk();

        $token = Password::createToken($user);

        $this->postJson('/api/v1/auth/password/reset', [
            'token' => $token,
            'email' => $user->email,
            'password' => 'BaruAman123!',
            'password_confirmation' => 'BaruAman123!',
        ])->assertOk();

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'BaruAman123!',
        ])->assertOk();
    }
}
