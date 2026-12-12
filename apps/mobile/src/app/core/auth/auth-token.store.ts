import { Injectable, signal } from '@angular/core';

/**
 * Estado del token de dispositivo en memoria.
 *
 * Vive separado de `DeviceAuthService` para que el interceptor HTTP pueda
 * leer el token sin crear una dependencia circular con `HttpClient`.
 */
@Injectable({ providedIn: 'root' })
export class AuthTokenStore {
  private readonly tokenState = signal<string | null>(null);

  readonly current = this.tokenState.asReadonly();

  set(token: string | null): void {
    this.tokenState.set(token);
  }

  clear(): void {
    this.tokenState.set(null);
  }
}
