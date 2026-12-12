<?php

namespace App\Exceptions;

use Exception;

class ActivationException extends Exception
{
    public static function invalid(): self
    {
        return new self('Código de activación inválido o expirado.');
    }

    public static function inactiveAccount(): self
    {
        return new self('La cuenta no está habilitada para activarse.');
    }

    public static function inactiveDepartment(): self
    {
        return new self('El departamento no está habilitado para activarse.');
    }
}
