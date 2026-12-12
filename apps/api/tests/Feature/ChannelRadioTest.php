<?php

namespace Tests\Feature;

use App\Models\Channel;
use App\Models\ChannelTransmissionLease;
use App\Models\Department;
use App\Models\Device;
use App\Models\User;
use App\Services\Channels\ChannelDirectory;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class ChannelRadioTest extends TestCase
{
    use RefreshDatabase;

    private const API_KEY = 'test-api-key-sirenis';

    private const API_SECRET = 'test-api-secret-sirenis-0123456789';

    private const E2EE_SECRET = 'test-e2ee-secret-sirenis';

    private Department $department;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'livekit.api_key' => self::API_KEY,
            'livekit.api_secret' => self::API_SECRET,
            'livekit.url' => 'ws://127.0.0.1:7880',
            'livekit.e2ee_secret' => self::E2EE_SECRET,
        ]);

        $this->department = Department::create([
            'name' => 'Recepción',
            'code' => 'RECEPCION',
            'is_active' => true,
        ]);
    }

    public function test_me_asigna_y_devuelve_el_canal_del_departamento(): void
    {
        [, , $token] = $this->createActivatedEmployee();

        $response = $this->withDeviceToken($token)->getJson('/api/v1/me');

        $response
            ->assertOk()
            ->assertJsonPath('data.channels.0.name', 'Recepción')
            ->assertJsonPath('data.channels.0.code', 'dept-recepcion');

        $this->assertDatabaseHas('channels', ['code' => 'dept-recepcion']);
        $this->assertDatabaseHas('channel_members', ['channel_id' => $response->json('data.channels.0.id')]);
    }

    public function test_emite_token_livekit_autenticado_con_identidad_real(): void
    {
        [$user, $device, $token] = $this->createActivatedEmployee();
        $channel = $this->defaultChannel($user);

        $response = $this->withDeviceToken($token)
            ->postJson('/api/v1/channels/'.$channel->getKey().'/livekit-token');

        $response
            ->assertOk()
            ->assertJsonPath('channel.id', $channel->getKey())
            ->assertJsonPath('url', 'ws://127.0.0.1:7880')
            ->assertJsonPath('expires_in', 300)
            ->assertJsonStructure(['token', 'url', 'channel' => ['id', 'name', 'code'], 'identity', 'e2ee_key']);

        $identity = sprintf('user-%s.device-%s', $user->getKey(), $device->getKey());
        $this->assertSame($identity, $response->json('identity'));

        $decoded = JWT::decode($response->json('token'), new Key(self::API_SECRET, 'HS256'));
        $this->assertSame($identity, $decoded->sub);
        $this->assertSame($user->name, $decoded->name);
        $this->assertSame($channel->getKey(), $decoded->video->room);
        $this->assertSame(['microphone'], $decoded->video->canPublishSources);
        $this->assertSame(
            hash_hmac('sha256', 'sirenis-radio:e2ee:'.$channel->getKey(), self::E2EE_SECRET),
            $response->json('e2ee_key'),
        );
    }

    public function test_token_sin_e2ee_cuando_no_hay_secreto_configurado(): void
    {
        config(['livekit.e2ee_secret' => '']);

        [, , $token] = $this->createActivatedEmployee();
        $channel = $this->defaultChannel(User::query()->firstOrFail());

        $this->withDeviceToken($token)
            ->postJson('/api/v1/channels/'.$channel->getKey().'/livekit-token')
            ->assertOk()
            ->assertJsonPath('e2ee_key', null);
    }

    public function test_token_rechaza_canal_ajeno(): void
    {
        [, , $token] = $this->createActivatedEmployee();
        $foreign = Channel::create([
            'name' => 'Dirección',
            'code' => 'direccion',
            'is_active' => true,
        ]);

        $this->withDeviceToken($token)
            ->postJson('/api/v1/channels/'.$foreign->getKey().'/livekit-token')
            ->assertForbidden();
    }

    public function test_token_rechaza_dispositivo_revocado(): void
    {
        [, $device, $token] = $this->createActivatedEmployee();
        $channel = $this->defaultChannel(User::query()->firstOrFail());
        $device->forceFill(['is_active' => false])->save();

        $this->withDeviceToken($token)
            ->postJson('/api/v1/channels/'.$channel->getKey().'/livekit-token')
            ->assertForbidden();
    }

    public function test_token_requiere_autenticacion(): void
    {
        $this->postJson('/api/v1/channels/'.Str::uuid().'/livekit-token')->assertUnauthorized();
    }

    public function test_concede_y_libera_el_turno_de_transmision(): void
    {
        [$user, $device, $token] = $this->createActivatedEmployee();
        $channel = $this->defaultChannel($user);

        $this->withDeviceToken($token)
            ->postJson('/api/v1/channels/'.$channel->getKey().'/transmission')
            ->assertOk()
            ->assertJsonPath('lease.holder', $user->name)
            ->assertJsonStructure(['lease' => ['holder', 'expires_at']]);

        $this->assertDatabaseHas('channel_transmission_leases', [
            'channel_id' => $channel->getKey(),
            'user_id' => $user->getKey(),
            'device_id' => $device->getKey(),
        ]);

        $this->withDeviceToken($token)
            ->deleteJson('/api/v1/channels/'.$channel->getKey().'/transmission')
            ->assertOk();

        $this->assertDatabaseCount('channel_transmission_leases', 0);
    }

    public function test_rechaza_turno_si_otro_companero_esta_hablando(): void
    {
        [$holder, , $holderToken] = $this->createActivatedEmployee('Ana Torres');
        $channel = $this->defaultChannel($holder);

        [$other, , $otherToken] = $this->createActivatedEmployee('Luis Pérez', attachTo: $channel);

        $this->withDeviceToken($holderToken)
            ->postJson('/api/v1/channels/'.$channel->getKey().'/transmission')
            ->assertOk();

        $this->withDeviceToken($otherToken)
            ->postJson('/api/v1/channels/'.$channel->getKey().'/transmission')
            ->assertStatus(409)
            ->assertJsonPath('holder.name', $holder->name)
            ->assertJsonPath('message', $holder->name.' está hablando en este canal.');

        // El turno del otro usuario no puede liberar el del titular.
        $this->withDeviceToken($otherToken)
            ->deleteJson('/api/v1/channels/'.$channel->getKey().'/transmission')
            ->assertOk();

        $this->assertDatabaseHas('channel_transmission_leases', ['user_id' => $holder->getKey()]);
    }

    public function test_permite_el_turno_cuando_la_concesion_caduco(): void
    {
        [$holder, , $holderToken] = $this->createActivatedEmployee('Ana Torres');
        $channel = $this->defaultChannel($holder);
        [, , $otherToken] = $this->createActivatedEmployee('Luis Pérez', attachTo: $channel);

        $this->withDeviceToken($holderToken)
            ->postJson('/api/v1/channels/'.$channel->getKey().'/transmission')
            ->assertOk();

        ChannelTransmissionLease::query()->where('channel_id', $channel->getKey())->update([
            'expires_at' => now()->subSecond(),
        ]);

        $this->withDeviceToken($otherToken)
            ->postJson('/api/v1/channels/'.$channel->getKey().'/transmission')
            ->assertOk();

        $this->assertDatabaseHas('channel_transmission_leases', ['user_id' => User::query()->where('name', 'Luis Pérez')->value('id')]);
    }

    public function test_turno_requiere_pertenencia_al_canal(): void
    {
        [, , $token] = $this->createActivatedEmployee();
        $foreign = Channel::create([
            'name' => 'Dirección',
            'code' => 'direccion',
            'is_active' => true,
        ]);

        $this->withDeviceToken($token)
            ->postJson('/api/v1/channels/'.$foreign->getKey().'/transmission')
            ->assertForbidden();
    }

    /**
     * @return array{0: User, 1: Device, 2: string}
     */
    private function createActivatedEmployee(string $name = 'Ana Torres', ?Channel $attachTo = null): array
    {
        $user = User::factory()->create([
            'name' => $name,
            'department_id' => $this->department->getKey(),
            'role' => User::ROLE_EMPLOYEE,
            'is_active' => true,
        ]);

        $device = Device::create([
            'user_id' => $user->getKey(),
            'platform' => 'android',
            'name' => 'Sirenis Radio Android',
            'last_seen_at' => now(),
            'is_active' => true,
        ]);

        $newToken = $user->createToken('device:'.$device->getKey(), ['device']);
        $newToken->accessToken->forceFill(['device_id' => $device->getKey()])->save();

        if ($attachTo !== null) {
            $attachTo->members()->attach($user->getKey(), [
                'id' => (string) Str::uuid(),
                'joined_at' => now(),
            ]);
        }

        return [$user, $device, $newToken->plainTextToken];
    }

    private function defaultChannel(User $user): Channel
    {
        $channel = app(ChannelDirectory::class)->availableFor($user)->first();

        $this->assertInstanceOf(Channel::class, $channel);

        return $channel;
    }

    /**
     * Evita que el guard de Sanctum reutilice el usuario de la petición anterior.
     */
    private function withDeviceToken(string $token): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($token);
    }
}
