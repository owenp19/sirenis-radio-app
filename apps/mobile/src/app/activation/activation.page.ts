import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { formatActivationCode, isCompleteActivationCode } from '../core/auth/activation-code';
import { DeviceAuthService } from '../core/auth/device-auth.service';
import { AppIconComponent } from '../shared/ui/app-icon';

@Component({
  selector: 'app-activation',
  templateUrl: 'activation.page.html',
  styleUrls: ['activation.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent, AppIconComponent],
})
export class ActivationPage {
  private readonly auth = inject(DeviceAuthService);
  private readonly router = inject(Router);

  protected readonly code = signal('');
  protected readonly submitting = signal(false);
  protected readonly activated = signal(false);
  protected readonly hasError = computed(() => this.errorMessage() !== null);
  protected readonly errorMessage = signal<string | null>(null);

  protected onCodeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const formatted = formatActivationCode(input.value);

    this.code.set(formatted);

    if (input.value !== formatted) {
      input.value = formatted;
    }

    if (this.errorMessage()) {
      this.errorMessage.set(null);
    }
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();

    if (this.submitting() || this.activated()) {
      return;
    }

    if (!isCompleteActivationCode(this.code())) {
      this.errorMessage.set('Introduce los 12 caracteres del código de activación.');

      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    try {
      await this.auth.activate(this.code());
      this.activated.set(true);

      await new Promise<void>((resolve) => setTimeout(resolve, 750));
      await this.router.navigateByUrl('/radio', { replaceUrl: true });
    } catch (error) {
      this.errorMessage.set(this.describeError(error));
    } finally {
      this.submitting.set(false);
    }
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 422) {
        const message = (error.error as { message?: unknown } | null)?.message;

        return typeof message === 'string' && message.length > 0
          ? message
          : 'El código no es válido o ya fue utilizado.';
      }

      if (error.status === 429) {
        return 'Demasiados intentos. Espera un momento y vuelve a intentarlo.';
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
      }
    }

    if (error instanceof Error && error.message.length > 0) {
      return error.message;
    }

    return 'No se pudo activar el dispositivo. Inténtalo de nuevo.';
  }
}
