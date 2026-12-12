<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\Activation\ActivationCodeGenerator;
use App\Services\Audit\AuditLogger;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Throwable;

#[Signature('sirenis:activation-code {employee_code? : Código de empleado} {--ttl= : Vigencia en horas (1-720)}')]
#[Description('Genera un código de activación de un solo uso para un trabajador existente (solo APP_ENV=local).')]
class GenerateActivationCode extends Command
{
    /**
     * Execute the console command.
     */
    public function handle(ActivationCodeGenerator $generator, AuditLogger $auditLogger): int
    {
        if (! app()->environment('local')) {
            $this->error('Este comando solo está disponible en APP_ENV=local.');

            return self::FAILURE;
        }

        $employeeCode = $this->argument('employee_code');

        if (! is_string($employeeCode) || $employeeCode === '') {
            if (! $this->input->isInteractive()) {
                $this->error('Debe indicar el código de empleado.');

                return self::FAILURE;
            }

            $employeeCode = (string) $this->ask('Código de empleado');
        }

        $ttlOption = $this->option('ttl');
        $ttlHours = null;

        if ($ttlOption !== null && $ttlOption !== '') {
            if (! ctype_digit((string) $ttlOption) || (int) $ttlOption < 1 || (int) $ttlOption > 720) {
                $this->error('La vigencia debe ser un número entero entre 1 y 720 horas.');

                return self::FAILURE;
            }

            $ttlHours = (int) $ttlOption;
        }

        $user = User::query()
            ->with('department')
            ->where('employee_code', $employeeCode)
            ->first();

        if ($user === null) {
            $this->error('No existe un trabajador con ese código de empleado.');

            return self::FAILURE;
        }

        if (! $user->is_active || $user->role !== User::ROLE_EMPLOYEE) {
            $this->error('El trabajador no está activo o no tiene rol de empleado.');

            return self::FAILURE;
        }

        if ($user->department === null || ! $user->department->is_active) {
            $this->error('El departamento del trabajador no está habilitado.');

            return self::FAILURE;
        }

        try {
            $result = $generator->generate($user, $ttlHours);
        } catch (Throwable $exception) {
            $this->error('No se pudo generar el código: '.$exception->getMessage());

            return self::FAILURE;
        }

        $auditLogger->record('activation_code.generated', null, $result->activationCode, null, [
            'user_id' => $user->getKey(),
            'expires_at' => $result->activationCode->expires_at->toIso8601String(),
        ]);

        $this->info('Código de activación generado.');
        $this->line('Trabajador: '.$user->name.' ('.$user->employee_code.')');
        $this->line('Código: '.$result->code);
        $this->line('Expira: '.$result->activationCode->expires_at->toDateTimeString());
        $this->warn('Entregue el código por un canal seguro. No se almacena en texto plano.');

        return self::SUCCESS;
    }
}
