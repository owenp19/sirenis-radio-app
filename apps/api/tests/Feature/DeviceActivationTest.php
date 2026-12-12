<?php

namespace Tests\Feature;

use App\Models\ActivationCode;
use App\Models\Department;
use App\Models\Device;
use App\Models\User;
use App\Services\Activation\ActivationCodeGenerator;
use App\Services\Activation\GeneratedActivationCode;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class DeviceActivationTest extends TestCase
{
    use RefreshDatabase;

    private Department $department;

    private User $employee;

    private ActivationCodeGenerator $generator;

    protected function setUp(): void
    {
        parent::setUp();

        config(['activation.hash_key' => 'test-activation-hash-key']);
        RateLimiter::clear('device-activation-minute:127.0.0.1');
        RateLimiter::clear('device-activation-hour:127.0.0.1');

        $this->department = Department::create([
            'name' => 'Recepción',
            'code' => 'RECEPCION',
            'is_active' => true,
        ]);

        $this->employee = User::factory()->create([
            'department_id' => $this->department->getKey(),
            'role' => User::ROLE_EMPLOYEE,
            'is_active' => true,
        ]);

        $this->generator = app(ActivationCodeGenerator::class);
    }

    public function test_activa_un_dispositivo_con_un_codigo_valido(): void
    {
        $generated = $this->issueCode();

        $response = $this->postJson('/api/v1/device-activation', [
            'activation_code' => $generated->code,
            'platform' => 'android',
            'device_name' => 'Sirenis Radio Android',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.employee_code', $this->employee->employee_code)
            ->assertJsonPath('user.role', User::ROLE_EMPLOYEE)
            ->assertJsonPath('user.department.code', $this->department->code)
            ->assertJsonPath('device.platform', 'android')
            ->assertJsonStructure([
                'token',
                'token_type',
                'user' => ['id', 'name', 'employee_code', 'role', 'is_active', 'department'],
                'device' => ['id', 'platform', 'name', 'is_active', 'last_seen_at'],
            ]);

        $deviceId = (string) $response->json('device.id');
        $plainTextToken = (string) $response->json('token');

        $this->assertNotSame('', $plainTextToken);
        $this->assertDatabaseHas('devices', [
            'id' => $deviceId,
            'user_id' => $this->employee->getKey(),
            'platform' => 'android',
            'is_active' => true,
        ]);
        $this->assertDatabaseHas('personal_access_tokens', [
            'device_id' => $deviceId,
            'tokenable_id' => $this->employee->getKey(),
        ]);

        $activationCode = $generated->activationCode->fresh();
        $this->assertSame(ActivationCode::STATUS_USED, $activationCode->status);
        $this->assertNotNull($activationCode->used_at);

        $this->assertDatabaseHas('audit_logs', [
            'event' => 'device.activated',
            'auditable_id' => $deviceId,
        ]);

        $metadata = (string) DB::table('audit_logs')->where('event', 'device.activated')->value('metadata');
        $this->assertStringNotContainsString($generated->code, $metadata);
        $this->assertStringNotContainsString($plainTextToken, $metadata);
    }

    public function test_un_codigo_no_puede_reutilizarse(): void
    {
        $generated = $this->issueCode();

        $this->postJson('/api/v1/device-activation', [
            'activation_code' => $generated->code,
            'platform' => 'android',
        ])->assertCreated();

        $this->postJson('/api/v1/device-activation', [
            'activation_code' => $generated->code,
            'platform' => 'android',
        ])->assertStatus(422);

        $this->assertSame(1, Device::query()->count());
        $this->assertSame(1, DB::table('personal_access_tokens')->count());
    }

    public function test_rechaza_un_codigo_expirado(): void
    {
        $code = 'ABCD-EFGH-JKMN';

        ActivationCode::create([
            'user_id' => $this->employee->getKey(),
            'code_hash' => $this->generator->hash($code),
            'expires_at' => now()->subMinute(),
            'status' => ActivationCode::STATUS_PENDING,
        ]);

        $this->postJson('/api/v1/device-activation', [
            'activation_code' => $code,
            'platform' => 'android',
        ])->assertStatus(422);

        $this->assertSame(0, Device::query()->count());
    }

    public function test_rechaza_un_trabajador_inactivo(): void
    {
        $generated = $this->issueCode();

        $this->employee->forceFill(['is_active' => false])->save();

        $this->postJson('/api/v1/device-activation', [
            'activation_code' => $generated->code,
            'platform' => 'android',
        ])->assertStatus(422);

        $this->assertSame(0, Device::query()->count());
        $this->assertSame(ActivationCode::STATUS_PENDING, $generated->activationCode->fresh()->status);
    }

    public function test_rechaza_un_departamento_deshabilitado(): void
    {
        $generated = $this->issueCode();

        $this->department->forceFill(['is_active' => false])->save();

        $this->postJson('/api/v1/device-activation', [
            'activation_code' => $generated->code,
            'platform' => 'android',
        ])->assertStatus(422);

        $this->assertSame(0, Device::query()->count());
    }

    public function test_rechaza_un_codigo_inexistente(): void
    {
        $this->postJson('/api/v1/device-activation', [
            'activation_code' => 'ZZZZ-ZZZZ-ZZZZ',
            'platform' => 'android',
        ])->assertStatus(422);

        $this->assertSame(0, Device::query()->count());
    }

    public function test_aplica_rate_limiting_al_endpoint_de_activacion(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/v1/device-activation', [
                'activation_code' => 'ZZZZ-ZZZZ-ZZZZ',
                'platform' => 'android',
            ])->assertStatus(422);
        }

        $this->postJson('/api/v1/device-activation', [
            'activation_code' => 'ZZZZ-ZZZZ-ZZZZ',
            'platform' => 'android',
        ])->assertStatus(429);
    }

    public function test_generar_un_nuevo_codigo_revoca_el_anterior(): void
    {
        $first = $this->issueCode();
        $second = $this->issueCode();

        $this->assertSame(ActivationCode::STATUS_REVOKED, $first->activationCode->fresh()->status);
        $this->assertSame(ActivationCode::STATUS_PENDING, $second->activationCode->fresh()->status);
        $this->assertSame(1, ActivationCode::query()->where('user_id', $this->employee->getKey())->where('status', ActivationCode::STATUS_PENDING)->count());
    }

    public function test_un_codigo_solo_activa_la_cuenta_del_trabajador_al_que_pertenece(): void
    {
        $otherEmployee = User::factory()->create([
            'department_id' => $this->department->getKey(),
            'role' => User::ROLE_EMPLOYEE,
            'is_active' => true,
        ]);

        $generated = $this->issueCode();

        $response = $this->postJson('/api/v1/device-activation', [
            'activation_code' => $generated->code,
            'platform' => 'android',
            'device_name' => 'Equipo Seguridad',
        ])->assertCreated();

        $response->assertJsonPath('user.id', $this->employee->getKey());
        $this->assertNotSame($otherEmployee->getKey(), $response->json('user.id'));
        $this->assertSame(0, Device::query()->where('user_id', $otherEmployee->getKey())->count());
        $this->assertSame(1, Device::query()->where('user_id', $this->employee->getKey())->count());
    }

    private function issueCode(): GeneratedActivationCode
    {
        return $this->generator->generate($this->employee);
    }
}
