<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Device;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DeviceRevocationTest extends TestCase
{
    use RefreshDatabase;

    public function test_revoca_un_dispositivo_propio_y_su_token(): void
    {
        [$user, $device, $token] = $this->createActivatedEmployee();

        $this->withToken($token)
            ->deleteJson('/api/v1/devices/'.$device->getKey())
            ->assertOk()
            ->assertJsonPath('device.is_active', false)
            ->assertJsonPath('device.id', $device->getKey());

        $device->refresh();
        $this->assertFalse($device->is_active);
        $this->assertNotNull($device->revoked_at);

        $this->assertSame(0, DB::table('personal_access_tokens')
            ->where('device_id', $device->getKey())
            ->where('tokenable_id', $user->getKey())
            ->count());

        $this->app['auth']->forgetGuards();

        $this->withToken($token)->getJson('/api/v1/me')->assertUnauthorized();

        $this->assertDatabaseHas('audit_logs', [
            'event' => 'device.revoked',
            'auditable_id' => $device->getKey(),
            'actor_user_id' => $user->getKey(),
        ]);
    }

    public function test_no_permite_revocar_un_dispositivo_ajeno(): void
    {
        [, $device] = $this->createActivatedEmployee();

        $other = User::factory()->create([
            'role' => User::ROLE_EMPLOYEE,
            'is_active' => true,
        ]);

        $otherToken = $other->createToken('device:other', ['device'])->plainTextToken;

        $this->withToken($otherToken)
            ->deleteJson('/api/v1/devices/'.$device->getKey())
            ->assertNotFound();

        $this->assertTrue($device->fresh()->is_active);
    }

    public function test_un_administrador_puede_revocar_un_dispositivo_ajeno(): void
    {
        [, $device] = $this->createActivatedEmployee();

        $administrator = User::factory()->create([
            'role' => User::ROLE_ADMINISTRATOR,
            'is_active' => true,
        ]);

        $administratorToken = $administrator->createToken('admin', ['*'])->plainTextToken;

        $this->withToken($administratorToken)
            ->deleteJson('/api/v1/devices/'.$device->getKey())
            ->assertOk();

        $this->assertFalse($device->fresh()->is_active);
    }

    public function test_revocar_un_dispositivo_ya_revocado_es_idempotente(): void
    {
        [$user, $device, $token] = $this->createActivatedEmployee();

        $secondToken = $user->createToken('second-device', ['device'])->plainTextToken;

        $this->withToken($token)->deleteJson('/api/v1/devices/'.$device->getKey())->assertOk();
        $this->withToken($secondToken)->deleteJson('/api/v1/devices/'.$device->getKey())->assertOk();

        $this->assertFalse($device->fresh()->is_active);
    }

    /**
     * @return array{0: User, 1: Device, 2: string}
     */
    private function createActivatedEmployee(): array
    {
        $department = Department::create([
            'name' => 'Recepción',
            'code' => 'RECEPCION',
            'is_active' => true,
        ]);

        $user = User::factory()->create([
            'department_id' => $department->getKey(),
            'role' => User::ROLE_EMPLOYEE,
            'is_active' => true,
        ]);

        $device = Device::create([
            'user_id' => $user->getKey(),
            'platform' => 'android',
            'name' => 'Sirenis Radio Android',
            'last_seen_at' => now(),
            'is_active' => true,
        ]);

        $newToken = $user->createToken('device:'.$device->getKey(), ['device']);
        $newToken->accessToken->forceFill(['device_id' => $device->getKey()])->save();

        return [$user, $device, $newToken->plainTextToken];
    }
}
