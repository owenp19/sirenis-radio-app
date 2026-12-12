<?php

namespace App\Console\Commands;

use App\Models\Department;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

#[Signature('sirenis:register-seguridad-interna {--dry-run : Muestra los cambios sin escribir en la base de datos}')]
#[Description('Registra o actualiza de forma idempotente el personal de Seguridad Interna.')]
class RegisterInternalSecurityStaff extends Command
{
    /**
     * @return list<array{name:string,employee_code:string,job_title:string}>
     */
    public static function roster(): array
    {
        return [
            ['name' => 'HUGO FLAUTERO', 'employee_code' => 'SSI-001', 'job_title' => 'Jefe de Seguridad'],
            ['name' => 'JHON TOMAS WILLIAMS JAMES', 'employee_code' => 'SSI-002', 'job_title' => 'Salvavidas'],
            ['name' => 'DWIGHT RODRIGUEZ BRANT', 'employee_code' => 'SSI-003', 'job_title' => 'Seguridad / Control'],
            ['name' => 'MARIA GUETTE VILLAREAL', 'employee_code' => 'SSI-004', 'job_title' => 'Seguridad / Control'],
            ['name' => 'SANTIAGO ARRIETA CABEZA', 'employee_code' => 'SSI-005', 'job_title' => 'Seguridad / Control'],
            ['name' => 'LUIS ARIEL IBARRA', 'employee_code' => 'SSI-006', 'job_title' => 'Seguridad / Control'],
            ['name' => 'OWEN PUSEY MENDOZA', 'employee_code' => 'SSI-007', 'job_title' => 'Seguridad / Control'],
            ['name' => 'DANIELA MANCERA ALVAREZ', 'employee_code' => 'SSI-008', 'job_title' => 'Seguridad / Control'],
        ];
    }

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $roster = self::roster();

        $ambiguous = $this->findAmbiguousMatches($roster);
        if ($ambiguous !== []) {
            $this->error('Se detectaron coincidencias ambiguas. No se cre? ninguna cuenta duplicada.');
            foreach ($ambiguous as $message) {
                $this->line('- '.$message);
            }

            return self::FAILURE;
        }

        $report = $dryRun
            ? $this->preview($roster)
            : DB::transaction(fn (): array => $this->apply($roster));

        $this->info($dryRun ? 'Simulaci?n completada (sin cambios).' : 'Registro de Seguridad Interna completado.');
        $this->line('Departamento: '.$report['department']['name'].' ('.$report['department']['code'].') ['.$report['department']['status'].']');

        $this->table(
            ['Trabajador', 'Identificador', 'Cargo', 'Estado'],
            array_map(static fn (array $row): array => [
                $row['name'],
                $row['employee_code'],
                $row['job_title'],
                $row['status'],
            ], $report['users']),
        );

        $this->line('Total: '.count($report['users']).' trabajadores. Creados: '.$report['created'].'. Actualizados: '.$report['updated'].'. Sin cambios: '.$report['unchanged'].'.');

        return self::SUCCESS;
    }

    /**
     * @param  list<array{name:string,employee_code:string,job_title:string}>  $roster
     * @return list<string>
     */
    private function findAmbiguousMatches(array $roster): array
    {
        $issues = [];
        $knownEmployeeCodes = array_column($roster, 'employee_code');
        $knownNames = array_map(fn (array $row): string => $this->normalizeName($row['name']), $roster);

        foreach ($roster as $entry) {
            $normalizedName = $this->normalizeName($entry['name']);

            $byCode = User::query()->where('employee_code', $entry['employee_code'])->first();
            $byName = User::query()->get()->filter(
                fn (User $user): bool => $this->normalizeName($user->name) === $normalizedName
            );

            if ($byCode !== null && $this->normalizeName($byCode->name) !== $normalizedName) {
                $issues[] = "El identificador {$entry['employee_code']} ya existe para \"{$byCode->name}\" y no coincide con \"{$entry['name']}\".";
            }

            foreach ($byName as $nameMatch) {
                if ($nameMatch->employee_code !== $entry['employee_code']) {
                    $issues[] = "Existe un usuario con nombre coincidente \"{$nameMatch->name}\" ({$nameMatch->employee_code}) que no coincide con el identificador esperado {$entry['employee_code']}.";
                }
            }

            if ($byCode !== null && $byCode->department_id !== null && $this->normalizeName($byCode->name) === $normalizedName) {
                $department = Department::query()->find($byCode->department_id);
                $target = $this->resolveDepartment(false);
                $belongsToTarget = $target !== null && $department !== null && $target->is($department);
                $belongsToSecurityDept = $department !== null && $this->isSecurityDepartment($department);
                $targetIsSecurity = $target !== null && $this->isSecurityDepartment($target);

                // Permite reasignar/normalizar solo cuando el destino es el mismo depto de seguridad resuelto.
                if ($department !== null && ! $belongsToTarget && ! ($belongsToSecurityDept && $targetIsSecurity)) {
                    $issues[] = "El usuario \"{$byCode->name}\" ({$entry['employee_code']}) pertenece a otro departamento ({$department->name}); no se reasignar? autom?ticamente.";
                }
            }
        }

        $otherSecurityUsers = User::query()
            ->whereNotIn('employee_code', $knownEmployeeCodes)
            ->get()
            ->filter(fn (User $user): bool => in_array($this->normalizeName($user->name), $knownNames, true));

        foreach ($otherSecurityUsers as $user) {
            $issues[] = "Existe otro usuario con nombre coincidente \"{$user->name}\" ({$user->employee_code}) fuera de la n?mina esperada.";
        }

        return array_values(array_unique($issues));
    }

    /**
     * @param  list<array{name:string,employee_code:string,job_title:string}>  $roster
     * @return array{department:array{name:string,code:string,status:string},users:list<array{name:string,employee_code:string,job_title:string,status:string}>,created:int,updated:int,unchanged:int}
     */
    private function preview(array $roster): array
    {
        $department = $this->resolveDepartment(false);
        $report = [
            'department' => [
                'name' => 'Seguridad Interna',
                'code' => $department !== null ? $department->code : $this->proposedDepartmentCode(),
                'status' => $department === null ? 'se crear?a' : ($this->departmentNeedsNormalization($department) ? 'se normalizar?a' : 'existente'),
            ],
            'users' => [],
            'created' => 0,
            'updated' => 0,
            'unchanged' => 0,
        ];

        foreach ($roster as $entry) {
            $user = $this->findExistingUser($entry);
            if ($user === null) {
                $status = 'se crear?a';
                $report['created']++;
            } elseif ($this->userNeedsUpdate($user, $department, $entry)) {
                $status = 'se actualizar?a';
                $report['updated']++;
            } else {
                $status = 'sin cambios';
                $report['unchanged']++;
            }

            $report['users'][] = $entry + ['status' => $status];
        }

        return $report;
    }

    /**
     * @param  list<array{name:string,employee_code:string,job_title:string}>  $roster
     * @return array{department:array{name:string,code:string,status:string},users:list<array{name:string,employee_code:string,job_title:string,status:string}>,created:int,updated:int,unchanged:int}
     */
    private function apply(array $roster): array
    {
        $department = $this->resolveDepartment(true);
        if ($department === null) {
            $department = $this->createDepartment();
            $departmentStatus = 'creado';
        } elseif ($this->departmentNeedsNormalization($department)) {
            $department->forceFill([
                'name' => 'Seguridad Interna',
                'is_active' => true,
                'description' => $department->description ?: 'Departamento de Seguridad Interna',
            ])->save();
            $departmentStatus = 'normalizado';
        } else {
            $departmentStatus = 'reutilizado';
        }

        $report = [
            'department' => [
                'name' => $department->name,
                'code' => $department->code,
                'status' => $departmentStatus,
            ],
            'users' => [],
            'created' => 0,
            'updated' => 0,
            'unchanged' => 0,
        ];

        foreach ($roster as $entry) {
            $user = $this->findExistingUser($entry);
            if ($user === null) {
                $user = new User;
                $user->forceFill([
                    'name' => $entry['name'],
                    'employee_code' => $entry['employee_code'],
                    'department_id' => $department->getKey(),
                    'role' => User::ROLE_EMPLOYEE,
                    'is_active' => true,
                    'email' => null,
                    'password' => null,
                ]);
                $user->save();
                $status = 'creado';
                $report['created']++;
            } else {
                $before = $user->only(['name', 'employee_code', 'department_id', 'role', 'is_active']);
                $user->forceFill([
                    'name' => $entry['name'],
                    'employee_code' => $entry['employee_code'],
                    'department_id' => $department->getKey(),
                    'role' => User::ROLE_EMPLOYEE,
                    'is_active' => true,
                ]);
                if ($user->isDirty()) {
                    $user->save();
                    $status = 'actualizado';
                    $report['updated']++;
                } elseif ($before['department_id'] !== $department->getKey()) {
                    $status = 'actualizado';
                    $report['updated']++;
                } else {
                    $status = 'sin cambios';
                    $report['unchanged']++;
                }
            }

            $report['users'][] = $entry + ['status' => $status];
        }

        return $report;
    }

    private function resolveDepartment(bool $lock): ?Department
    {
        $query = Department::query()->orderBy('id');
        if ($lock) {
            $query->lockForUpdate();
        }

        $departments = $query->get();

        $exact = $departments->first(fn (Department $department): bool => $this->normalizeName($department->name) === $this->normalizeName('Seguridad Interna'));
        if ($exact !== null) {
            return $exact;
        }

        return $departments->first(fn (Department $department): bool => $this->isSecurityDepartment($department));
    }

    private function createDepartment(): Department
    {
        return Department::create([
            'name' => 'Seguridad Interna',
            'code' => $this->proposedDepartmentCode(),
            'description' => 'Departamento de Seguridad Interna',
            'is_active' => true,
        ]);
    }

    private function proposedDepartmentCode(): string
    {
        $base = 'SEGURIDAD-INTERNA';
        $code = $base;
        $suffix = 2;

        while (Department::query()->where('code', $code)->exists()) {
            $code = $base.'-'.$suffix;
            $suffix++;
        }

        return $code;
    }

    private function departmentNeedsNormalization(Department $department): bool
    {
        return $department->name !== 'Seguridad Interna' || ! $department->is_active;
    }

    private function isSecurityDepartment(Department $department): bool
    {
        $normalized = $this->normalizeName($department->name);

        return str_contains($normalized, 'SEGURIDAD');
    }

    /**
     * @param  array{name:string,employee_code:string,job_title:string}  $entry
     */
    private function findExistingUser(array $entry): ?User
    {
        $byCode = User::query()->where('employee_code', $entry['employee_code'])->first();
        if ($byCode !== null) {
            return $byCode;
        }

        $normalizedName = $this->normalizeName($entry['name']);
        $matches = User::query()->get()->filter(
            fn (User $user): bool => $this->normalizeName($user->name) === $normalizedName
        )->values();

        return $matches->count() === 1 ? $matches->first() : null;
    }

    /**
     * @param  array{name:string,employee_code:string,job_title:string}  $entry
     */
    private function userNeedsUpdate(User $user, ?Department $department, array $entry): bool
    {
        $departmentId = $department?->getKey();

        return $user->name !== $entry['name']
            || $user->employee_code !== $entry['employee_code']
            || $user->department_id !== $departmentId
            || $user->role !== User::ROLE_EMPLOYEE
            || ! $user->is_active;
    }

    private function normalizeName(string $value): string
    {
        $normalized = Str::ascii($value);
        $normalized = preg_replace('/\s+/', ' ', trim($normalized));

        return Str::upper((string) $normalized);
    }
}
