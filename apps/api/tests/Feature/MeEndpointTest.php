<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Device;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MeEndpointTest extends TestCase
{
    use RefreshDatabase;

    public function test_devuelve_la_cuenta_y_el_dispositivo_autenticado(): void
    {
        [$user, $device, $token] = $this->createActivatedEmployee();

        $response = $this->withToken($token)->getJson('/api/v1/me');

        $response
            ->assertOk()
            ->assertJsonPath('data.user.id', $user->getKey())
            ->assertJsonPath('data.user.employee_code', $user->employee_code)
            ->assertJsonPath('data.user.role', User::ROLE_EMPLOYEE)
            ->assertJsonPath('data.user.department.code', 'RECEPCION')
            ->assertJsonPath('data.device.id', $device->getKey())
            ->assertJsonPath('data.device.platform', 'android');
    }

    public function test_actualiza_last_seen_del_dispositivo(): void
    {
        [, $device, $token] = $this->createActivatedEmployee();

        $this->withToken($token)->getJson('/api/v1/me')->assertOk();

        $this->assertNotNull($device->fresh()->last_seen_at);
    }

    public function test_no_expone_campos_sensibles(): void
    {
        [, , $token] = $this->createActivatedEmployee();

        $response = $this->withToken($token)->getJson('/api/v1/me');

        $response->assertOk();
        $this->assertArrayNotHasKey('email', $response->json('data.user'));
        $this->assertArrayNotHasKey('password', $response->json('data.user'));
    }

    public function test_requiere_autenticacion(): void
    {
        $this->getJson('/api/v1/me')->assertUnauthorized();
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
