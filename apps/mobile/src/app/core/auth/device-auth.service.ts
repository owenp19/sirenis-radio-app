import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import type {
  ActivationResponse,
  AuthenticatedDevice,
  AuthenticatedUser,
  ChannelSummary,
  MeResponse,
} from '../models/device-session.model';
import { AppPlatformService } from '../platform/app-platform.service';
import { SecureStorageService } from '../services/secure-storage.service';

import { AuthTokenStore } from './auth-token.store';

const TOKEN_STORAGE_KEY = 'sirenis.device.token';

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403);
}

/**
 * Sesión del dispositivo activado.
 *
 * Reglas:
 * - El token vive en memoria y, en Android/iOS, en almacenamiento seguro nativo.
 * - En navegador no se persiste nada: la sesión dura lo que dura la pestaña.
 * - Si el backend revoca el dispositivo (401/403), la sesión local se limpia.
 */
@Injectable({ providedIn: 'root' })
export class DeviceAuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(SecureStorageService);
  private readonly tokenStore = inject(AuthTokenStore);
  private readonly platform = inject(AppPlatformService);

  private readonly userState = signal<AuthenticatedUser | null>(null);
  private readonly deviceState = signal<AuthenticatedDevice | null>(null);
  private readonly channelsState = signal<ChannelSummary[]>([]);
  private initialization: Promise<boolean> | null = null;

  readonly user = this.userState.asReadonly();
  readonly device = this.deviceState.asReadonly();
  readonly channels = this.channelsState.asReadonly();
  readonly isAuthenticated = computed(() => this.tokenStore.current() !== null);

  /**
   * Restaura la sesión y verifica el dispositivo contra el backend.
   * Se ejecuta una sola vez por ciclo de vida de la aplicación.
   */
  async initialize(): Promise<boolean> {
    if (!this.initialization) {
      this.initialization = this.bootstrap();
    }

    return this.initialization;
  }

  /**
   * Canjea un código de un solo uso, guarda el token y carga el perfil.
   */
  async activate(rawCode: string): Promise<void> {
    const response = await firstValueFrom(
      this.http.post<ActivationResponse>(`${environment.apiBaseUrl}/api/v1/device-activation`, {
        activation_code: rawCode,
        platform: this.resolvePlatform(),
        device_name: this.resolveDeviceName(),
      }),
    );

    await this.persistToken(response.token);
    this.userState.set(response.user);
    this.deviceState.set(response.device);
    this.channelsState.set(response.channels ?? []);
    // La sesión ya es válida: el guard de /radio no debe reutilizar el
    // resultado negativo del bootstrap previo a la activación.
    this.initialization = Promise.resolve(true);

    // El backend confirma la cuenta y actualiza `last_seen_at` en /me.
    try {
      await this.refresh();
    } catch (error) {
      if (isUnauthorizedError(error)) {
        await this.clearSession();
        throw error;
      }
    }
  }

  /**
   * Recarga el perfil desde `GET /api/v1/me`.
   */
  async refresh(): Promise<void> {
    const response = await firstValueFrom(this.http.get<MeResponse>(`${environment.apiBaseUrl}/api/v1/me`));
    const device = response.data.device;

    if (device && !device.is_active) {
      await this.clearSession();
      throw new HttpErrorResponse({ status: 401, statusText: 'Device revoked' });
    }

    this.userState.set(response.data.user);
    this.deviceState.set(device);
    this.channelsState.set(response.data.channels ?? []);
  }

  /**
   * Desvincula el dispositivo actual y elimina la sesión local.
   */
  async revokeCurrentDevice(): Promise<void> {
    const deviceId = this.deviceState()?.id;

    if (deviceId) {
      await firstValueFrom(
        this.http.delete(`${environment.apiBaseUrl}/api/v1/devices/${encodeURIComponent(deviceId)}`),
      );
    }

    await this.clearSession();
  }

  /**
   * Elimina la sesión de memoria y del almacenamiento seguro nativo.
   */
  async clearSession(): Promise<void> {
    this.tokenStore.clear();
    this.userState.set(null);
    this.deviceState.set(null);
    this.channelsState.set([]);
    this.initialization = null;

    if (!this.storage.isPlatformNative()) {
      return;
    }

    try {
      await this.storage.remove(TOKEN_STORAGE_KEY);
    } catch {
      // La sesión en memoria ya quedó invalidada; no se bloquea al usuario.
    }
  }

  private async bootstrap(): Promise<boolean> {
    try {
      if (!this.tokenStore.current()) {
        const storedToken = await this.readStoredToken();

        if (!storedToken) {
          return false;
        }

        this.tokenStore.set(storedToken);
      }

      await this.refresh();

      return true;
    } catch (error) {
      if (isUnauthorizedError(error)) {
        await this.clearSession();

        return false;
      }

      // Error de red: conservamos el token y permitimos reintentar desde /radio.
      return this.tokenStore.current() !== null;
    }
  }

  private async readStoredToken(): Promise<string | null> {
    if (!this.storage.isPlatformNative()) {
      return null;
    }

    try {
      return await this.storage.get(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private async persistToken(token: string): Promise<void> {
    this.tokenStore.set(token);

    if (!this.storage.isPlatformNative()) {
      return;
    }

    try {
      await this.storage.set(TOKEN_STORAGE_KEY, token);
    } catch {
      this.tokenStore.clear();
      throw new Error('No se pudo guardar la sesión de forma segura en este dispositivo.');
    }
  }

  private resolvePlatform(): 'android' | 'ios' | 'web' {
    return this.platform.nativePlatform();
  }

  private resolveDeviceName(): string {
    const platform = this.resolvePlatform();

    if (platform === 'android') {
      return 'Sirenis Radio Android';
    }

    if (platform === 'ios') {
      return 'Sirenis Radio iOS';
    }

    return 'Sirenis Radio Web';
  }
}
