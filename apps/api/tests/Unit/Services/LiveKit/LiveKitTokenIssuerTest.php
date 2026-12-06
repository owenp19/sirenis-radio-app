<?php

namespace Tests\Unit\Services\LiveKit;

use App\Services\LiveKit\LiveKitTokenIssuer;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Tests\TestCase;

class LiveKitTokenIssuerTest extends TestCase
{
    private const API_KEY = 'test-api-key-1234567890-abcdef-ghij';

    private const API_SECRET = 'test-api-secret-1234567890-abcdef-ghij-klmn';

    private const LIVEKIT_URL = 'ws://127.0.0.1:7880';

    private LiveKitTokenIssuer $issuer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->issuer = new LiveKitTokenIssuer(self::API_KEY, self::API_SECRET, self::LIVEKIT_URL);
    }

    public function test_genera_token_firmado_con_hs256(): void
    {
        $token = $this->issuer->issue('test-identity', 'test-room');

        $this->assertIsString($token);
        $this->assertNotEmpty($token);

        $decoded = JWT::decode($token, new Key(self::API_SECRET, 'HS256'));
        $this->assertNotNull($decoded);
    }

    public function test_token_tiene_issuer_correcto(): void
    {
        $token = $this->issuer->issue('test-identity', 'test-room');
        $decoded = JWT::decode($token, new Key(self::API_SECRET, 'HS256'));

        $this->assertSame(self::API_KEY, $decoded->iss);
    }

    public function test_token_tiene_identidad_correcta(): void
    {
        $identity = 'test-uuid-opaco-123';
        $token = $this->issuer->issue($identity, 'test-room');
        $decoded = JWT::decode($token, new Key(self::API_SECRET, 'HS256'));

        $this->assertSame($identity, $decoded->sub);
    }

    public function test_token_tiene_expiracion_en_el_futuro(): void
    {
        $token = $this->issuer->issue('test-identity', 'test-room');
        $decoded = JWT::decode($token, new Key(self::API_SECRET, 'HS256'));

        $this->assertGreaterThan(time(), $decoded->exp);
        $this->assertLessThanOrEqual(time() + 600, $decoded->exp);
    }

    public function test_permisos_video_incluyen_publicacion_y_suscripcion(): void
    {
        $token = $this->issuer->issue('test-identity', 'test-room');
        $decoded = JWT::decode($token, new Key(self::API_SECRET, 'HS256'));

        $video = $decoded->video ?? (object) [];
        $this->assertTrue($video->roomJoin ?? false);
        $this->assertTrue($video->canPublish ?? false);
        $this->assertTrue($video->canSubscribe ?? false);
        $this->assertSame('test-room', $video->room ?? '');
        $this->assertFalse($video->canPublishData ?? true);
        $this->assertSame(['microphone'], $video->canPublishSources ?? []);
    }

    public function test_no_concede_permisos_administrativos(): void
    {
        $token = $this->issuer->issue('test-identity', 'test-room');
        $decoded = JWT::decode($token, new Key(self::API_SECRET, 'HS256'));

        $video = $decoded->video ?? (object) [];
        $this->assertFalse($video->canPublishData ?? true);
        $this->assertFalse(property_exists($video, 'roomCreate'));
        $this->assertFalse(property_exists($video, 'roomList'));
        $this->assertFalse(property_exists($video, 'roomDelete'));
    }

    public function test_ttl_maximo_de_10_minutos(): void
    {
        $token = $this->issuer->issue('test-identity', 'test-room', 600);
        $decoded = JWT::decode($token, new Key(self::API_SECRET, 'HS256'));

        $this->assertGreaterThanOrEqual(time() + 599, $decoded->exp);
    }

    public function test_rechaza_ttl_fuera_de_rango(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        $this->issuer->issue('test-identity', 'test-room', 700);
    }

    public function test_rechaza_identidad_vacia(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        $this->issuer->issue('', 'test-room');
    }

    public function test_rechaza_sala_vacia(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        $this->issuer->issue('test-identity', '');
    }

    public function test_no_expone_api_secret_en_el_token(): void
    {
        $token = $this->issuer->issue('test-identity', 'test-room');
        $this->assertStringNotContainsString('test-api-secret-1234567890-abcdef', $token);
    }
}
