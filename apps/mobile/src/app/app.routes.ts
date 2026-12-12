import type { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'welcome',
    canActivate: [guestGuard],
    loadComponent: () => import('./welcome/welcome.page').then((m) => m.WelcomePage),
  },
  {
    path: 'activation',
    canActivate: [guestGuard],
    loadComponent: () => import('./activation/activation.page').then((m) => m.ActivationPage),
  },
  {
    path: 'radio',
    canActivate: [authGuard],
    loadComponent: () => import('./radio/radio.page').then((m) => m.RadioPage),
  },
  {
    path: 'dev/livekit-poc',
    loadComponent: () => import('./dev/livekit-poc/livekit-poc.component').then((m) => m.LiveKitPocComponent),
  },
  {
    path: 'home',
    redirectTo: 'welcome',
    pathMatch: 'full',
  },
  {
    path: '',
    redirectTo: 'welcome',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'welcome',
  },
];
