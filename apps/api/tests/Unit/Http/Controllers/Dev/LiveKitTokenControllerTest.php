<?php

namespace Tests\Unit\Http\Controllers\Dev;

use App\Http\Controllers\Dev\LiveKitTokenController;
use App\Services\LiveKit\LiveKitTokenIssuer;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Http\Request;
use Tests\TestCase;

class LiveKitTokenControllerTest extends TestCase
{
    private LiveKitTokenIssuer $issuer;

    private LiveKitTokenController $controller;

    protected function setUp(): void
    {
        parent::setUp();
        $this->issuer = new LiveKitTokenIssuer('test-key-1234567890-abcdef', 'test-secret-1234567890-abcdef-ghij', 'ws://127.0.0.1:7880');
        $this->controller = new LiveKitTokenController;
    }

    public function test_rechaza_cuando_no_existen_credenciales_de_livekit(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        new LiveKitTokenIssuer('', '', '');
    }

    public function test_no_expone_api_secret_en_respuesta(): void
    {
        $token = $this->issuer->issue('test-identity', 'test-room');
        $this->assertStringNotContainsString('test-secret-1234567890-abcdef-ghij', $token);
    }

    public function test_genera_token_con_expiracion_maxima_10_minutos(): void
    {
        $token = $this->issuer->issue('test-identity', 'test-room', 600);
        $decoded = JWT::decode($token, new Key('test-secret-1234567890-abcdef-ghij', 'HS256'));

        $this->assertLessThanOrEqual(time() + 600, $decoded->exp);
        $this->assertGreaterThan(time(), $decoded->exp);
    }

    public function test_controlador_valida_clave_de_desarrollo(): void
    {
        $request = Request::create('/api/dev/livekit/token', 'POST', [], [], [], [], json_encode([
            'identity' => 'test-identity',
            'room' => 'test-room',
        ]));

        $reflection = new \ReflectionClass($this->controller);
        $method = $reflection->getMethod('validateDevKey');
        $method->setAccessible(true);

        // Sin configuración de clave esperada, debe retornar false
        $this->assertFalse($method->invoke($this->controller, $request));
    }
}
