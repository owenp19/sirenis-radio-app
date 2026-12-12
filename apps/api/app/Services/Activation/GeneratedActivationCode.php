<?php

namespace App\Services\Activation;

use App\Models\ActivationCode;

class GeneratedActivationCode
{
    public function __construct(
        public readonly string $code,
        public readonly ActivationCode $activationCode,
    ) {}
}
