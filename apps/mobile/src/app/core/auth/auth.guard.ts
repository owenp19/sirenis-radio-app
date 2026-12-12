import { inject } from '@angular/core';
import type { CanActivateFn, UrlTree } from '@angular/router';
import { Router } from '@angular/router';

import { DeviceAuthService } from './device-auth.service';

/** Protege /radio: sin dispositivo autorizado se vuelve a la activación. */
export const authGuard: CanActivateFn = async (): Promise<boolean | UrlTree> => {
  const auth = inject(DeviceAuthService);
  const router = inject(Router);

  return (await auth.initialize()) ? true : router.createUrlTree(['/activation']);
};

/** Evita mostrar la activación si el dispositivo ya está autorizado. */
export const guestGuard: CanActivateFn = async (): Promise<boolean | UrlTree> => {
  const auth = inject(DeviceAuthService);
  const router = inject(Router);

  return (await auth.initialize()) ? router.createUrlTree(['/radio']) : true;
};
