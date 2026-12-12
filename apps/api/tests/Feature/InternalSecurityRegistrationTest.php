<?php

namespace Tests\Feature;

use App\Models\ActivationCode;
use App\Models\Department;
use App\Models\User;
use App\Services\Activation\ActivationCodeGenerator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class InternalSecurityRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registra_departamento_y_ocho_trabajadores_de_seguridad_interna(): void
    {
        $this->artisan('sirenis:register-seguridad-interna')
            ->assertSuccessful();

        $department = Department::query()->where('name', 'Seguridad Interna')->first();
        $this->assertNotNull($department);
        $this->assertTrue($department->is_active);
        $this->assertNotSame('', $department->code);

        $this->assertSame(1, Department::query()->whereRaw('LOWER(name) LIKE ?', ['%seguridad%'])->count());
        $this->assertSame(8, User::query()->where('department_id', $department->id)->count());

        $hugo = User::query()->where('employee_code', 'SSI-001')->firstOrFail();
        $this->assertSame('HUGO FLAUTERO', $hugo->name);
        $this->assertSame(User::ROLE_EMPLOYEE, $hugo->role);
        $this->assertTrue($hugo->is_active);
        $this->assertSame($department->id, $hugo->department_id);

        $expected = [
            'SSI-001' => 'HUGO FLAUTERO',
            'SSI-002' => 'JHON TOMAS WILLIAMS JAMES',
            'SSI-003' => 'DWIGHT RODRIGUEZ BRANT',
            'SSI-004' => 'MARIA GUETTE VILLAREAL',
            'SSI-005' => 'SANTIAGO ARRIETA CABEZA',
            'SSI-006' => 'LUIS ARIEL IBARRA',
            'SSI-007' => 'OWEN PUSEY MENDOZA',
            'SSI-008' => 'DANIELA MANCERA ALVAREZ',
        ];

        foreach ($expected as $code => $name) {
            $user = User::query()->where('employee_code', $code)->first();
            $this->assertNotNull($user, "Falta {$code}");
            $this->assertSame($name, $user->name);
            $this->assertSame(User::ROLE_EMPLOYEE, $user->role);
            $this->assertTrue($user->is_active);
            $this->assertSame($department->id, $user->department_id);
        }
    }

    public function test_registro_es_idempotente_y_normaliza_departamento_existente(): void
    {
        $department = Department::create([
            'name' => 'Seguridad',
            'code' => 'SEGURIDAD',
            'is_active' => true,
        ]);

        User::factory()->create([
            'name' => 'HUGO FLAUTERO',
            'employee_code' => 'SSI-001',
            'department_id' => $department->id,
            'role' => User::ROLE_EMPLOYEE,
            'is_active' => true,
        ]);

        $this->artisan('sirenis:register-seguridad-interna')->assertSuccessful();
        $this->artisan('sirenis:register-seguridad-interna')->assertSuccessful();

        $department->refresh();
        $this->assertSame('Seguridad Interna', $department->name);
        $this->assertSame('SEGURIDAD', $department->code);
        $this->assertTrue($department->is_active);

        $this->assertSame(1, Department::query()->count());
        $this->assertSame(8, User::query()->count());
        $this->assertSame(1, User::query()->where('employee_code', 'SSI-001')->count());

        $hugo = User::query()->where('employee_code', 'SSI-001')->firstOrFail();
        $this->assertSame(User::ROLE_EMPLOYEE, $hugo->role);
        $this->assertSame($department->id, $hugo->department_id);
    }

    public function test_no_crea_duplicado_ante_coincidencia_ambigua(): void
    {
        $other = Department::create([
            'name' => 'Recepci?n',
            'code' => 'RECEPCION',
            'is_active' => true,
        ]);

        User::factory()->create([
            'name' => 'HUGO FLAUTERO',
            'employee_code' => 'OTRO-001',
            'department_id' => $other->id,
            'role' => User::ROLE_EMPLOYEE,
            'is_active' => true,
        ]);

        $this->artisan('sirenis:register-seguridad-interna')
            ->assertFailed();

        $this->assertSame(1, User::query()->whereRaw('UPPER(name) = ?', ['HUGO FLAUTERO'])->count());
        $this->assertDatabaseMissing('users', ['employee_code' => 'SSI-001']);
    }

    public function test_emite_codigos_reales_una_sola_vez_con_hash_coincidente(): void
    {
        config(['activation.hash_key' => 'test-activation-hash-key']);

        $this->artisan('sirenis:register-seguridad-interna')->assertSuccessful();

        $exitCode = Artisan::call('sirenis:issue-seguridad-interna-codes', [
            '--ttl' => '24',
            '--force' => true,
        ]);

        $this->assertSame(0, $exitCode);
        $output = Artisan::output();

        $this->assertStringContainsString('NOMBRE | IDENTIFICADOR | C?DIGO DE ACTIVACI?N | VENCIMIENTO', $output);
        $this->assertSame(8, ActivationCode::query()->where('status', ActivationCode::STATUS_PENDING)->count());

        $generator = app(ActivationCodeGenerator::class);
        $rows = [];

        $lines = preg_split('/\R/', $output) ?: [];
        foreach ($lines as $line) {
            if (! str_contains($line, ' | SSI-00')) {
                continue;
            }

            $parts = array_map('trim', explode('|', $line));
            if (count($parts) !== 4) {
                continue;
            }

            [$name, $identifier, $plainCode, $expiresAt] = $parts;
            $rows[$identifier] = $plainCode;

            $user = User::query()->where('employee_code', $identifier)->firstOrFail();
            $this->assertSame($name, $user->name);

            $hash = $generator->hash($plainCode);
            $code = ActivationCode::query()
                ->where('user_id', $user->id)
                ->where('code_hash', $hash)
                ->where('status', ActivationCode::STATUS_PENDING)
                ->first();

            $this->assertNotNull($code, "No se encontr? hash coincidente para {$identifier}");
            $this->assertTrue($code->expires_at->greaterThan(now()->addHours(23)));
            $this->assertTrue($code->expires_at->lessThanOrEqualTo(now()->addHours(24)->addMinute()));
            $this->assertNotSame('', $expiresAt);
        }

        $this->assertCount(8, $rows);
        $this->assertSame(8, count(array_unique(array_values($rows))));
    }
}
