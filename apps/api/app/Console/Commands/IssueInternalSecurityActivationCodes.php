<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\Activation\ActivationCodeGenerator;
use App\Services\Audit\AuditLogger;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Throwable;

#[Signature('sirenis:issue-seguridad-interna-codes {employee_code? : Identificador de empleado (ej. SSI-007). Si se omite, emite para los 8.} {--ttl=24 : Vigencia en horas (1-720)} {--force : Confirma la emisi?n de c?digos reales}')]
#[Description('Emite c?digos de activaci?n reales (una sola vez en terminal) para Seguridad Interna. Solo APP_ENV=local/testing.')]
class IssueInternalSecurityActivationCodes extends Command
{
    public function handle(ActivationCodeGenerator $generator, AuditLogger $auditLogger): int
    {
        if (! app()->environment(['local', 'testing'])) {
            $this->error('Este comando solo est? disponible en APP_ENV=local/testing.');

            return self::FAILURE;
        }

        if (! $this->option('force')) {
            $this->error('Debe confirmar con --force. Los c?digos se mostrar?n una sola vez y no deben guardarse en archivos/logs.');

            return self::FAILURE;
        }

        $ttlOption = $this->option('ttl');
        if (! ctype_digit((string) $ttlOption) || (int) $ttlOption < 1 || (int) $ttlOption > 720) {
            $this->error('La vigencia debe ser un n?mero entero entre 1 y 720 horas.');

            return self::FAILURE;
        }
        $ttlHours = (int) $ttlOption;

        $roster = RegisterInternalSecurityStaff::roster();
        $requested = $this->argument('employee_code');

        if (is_string($requested) && $requested !== '') {
            $requested = strtoupper(trim($requested));
            $roster = array_values(array_filter($roster, fn (array $entry): bool => $entry['employee_code'] === $requested));

            if ($roster === []) {
                $this->error("Identificador no v?lido para Seguridad Interna: {$requested}. Use uno de: ".implode(', ', array_column(RegisterInternalSecurityStaff::roster(), 'employee_code')));

                return self::FAILURE;
            }
        }

        $users = [];

        foreach ($roster as $entry) {
            $user = User::query()
                ->with('department')
                ->where('employee_code', $entry['employee_code'])
                ->first();

            if ($user === null) {
                $this->error("No existe el trabajador {$entry['name']} ({$entry['employee_code']}). Ejecute primero sirenis:register-seguridad-interna.");

                return self::FAILURE;
            }

            if (! $user->is_active || $user->role !== User::ROLE_EMPLOYEE) {
                $this->error("El trabajador {$entry['name']} ({$entry['employee_code']}) no est? activo o no tiene rol employee.");

                return self::FAILURE;
            }

            if ($user->department === null || $user->department->name !== 'Seguridad Interna' || ! $user->department->is_active) {
                $this->error("El trabajador {$entry['name']} ({$entry['employee_code']}) no pertenece a un departamento Seguridad Interna activo.");

                return self::FAILURE;
            }

            $users[] = $user;
        }

        $issued = [];

        try {
            $issued = DB::transaction(function () use ($users, $generator, $auditLogger, $ttlHours): array {
                $rows = [];

                foreach ($users as $user) {
                    $result = $generator->generate($user, $ttlHours);

                    $auditLogger->record('activation_code.generated', null, $result->activationCode, null, [
                        'user_id' => $user->getKey(),
                        'expires_at' => $result->activationCode->expires_at->toIso8601String(),
                        'batch' => 'seguridad-interna',
                    ]);

                    $rows[] = ['user' => $user, 'result' => $result];
                }

                return $rows;
            });
        } catch (Throwable $exception) {
            $this->error('No se pudieron generar los c?digos: '.$exception->getMessage());

            return self::FAILURE;
        }

        $this->warn('C?DIGOS DE ACTIVACI?N (MOSTRAR UNA SOLA VEZ). No copiar a Git, docs, logs ni chats.');
        $this->line('NOMBRE | IDENTIFICADOR | C?DIGO DE ACTIVACI?N | VENCIMIENTO');

        foreach ($issued as $row) {
            $user = $row['user'];
            $result = $row['result'];
            $this->line($user->name.' | '.$user->employee_code.' | '.$result->code.' | '.$result->activationCode->expires_at->toDateTimeString());
        }

        $this->warn('Fin. Estos c?digos no se almacenan en texto plano; solo existe su hash en la base de datos.');

        return self::SUCCESS;
    }
}
