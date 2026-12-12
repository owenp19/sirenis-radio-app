<?php

namespace Tests\Feature;

use App\Models\ActivationCode;
use App\Models\Department;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ActivationCodeCommandTest extends TestCase
{
    use RefreshDatabase;

    private User $employee;

    protected function setUp(): void
    {
        parent::setUp();

        config(['activation.hash_key' => 'test-activation-hash-key']);
        $this->app['env'] = 'local';

        $department = Department::create([
            'name' => 'Recepción',
            'code' => 'RECEPCION',
            'is_active' => true,
        ]);

        $this->employee = User::factory()->create([
            'department_id' => $department->getKey(),
            'role' => User::ROLE_EMPLOYEE,
            'is_active' => true,
        ]);
    }

    public function test_genera_un_codigo_para_un_trabajador_existente_en_local(): void
    {
        $this->artisan('sirenis:activation-code', [
            'employee_code' => $this->employee->employee_code,
        ])
            ->expectsOutputToContain('Código de activación generado.')
            ->assertExitCode(0);

        $activationCode = ActivationCode::query()
            ->where('user_id', $this->employee->getKey())
            ->first();

        $this->assertNotNull($activationCode);
        $this->assertSame(ActivationCode::STATUS_PENDING, $activationCode->status);
        $this->assertSame(64, strlen($activationCode->code_hash));

        $this->assertDatabaseHas('audit_logs', [
            'event' => 'activation_code.generated',
            'auditable_id' => $activationCode->getKey(),
        ]);
    }

    public function test_no_funciona_fuera_de_local(): void
    {
        $this->app['env'] = 'production';

        $this->artisan('sirenis:activation-code', [
            'employee_code' => $this->employee->employee_code,
        ])
            ->expectsOutputToContain('solo está disponible en APP_ENV=local')
            ->assertExitCode(1);

        $this->assertSame(0, ActivationCode::query()->count());
    }

    public function test_rechaza_un_trabajador_inactivo(): void
    {
        $this->employee->forceFill(['is_active' => false])->save();

        $this->artisan('sirenis:activation-code', [
            'employee_code' => $this->employee->employee_code,
        ])->assertExitCode(1);

        $this->assertSame(0, ActivationCode::query()->count());
    }

    public function test_rechaza_una_vigencia_invalida(): void
    {
        $this->artisan('sirenis:activation-code', [
            'employee_code' => $this->employee->employee_code,
            '--ttl' => '0',
        ])->assertExitCode(1);

        $this->assertSame(0, ActivationCode::query()->count());
    }
}
