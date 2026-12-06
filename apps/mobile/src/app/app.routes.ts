import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'dev/livekit-poc',
    loadComponent: () => import('./dev/livekit-poc/livekit-poc.component').then((m) => m.LiveKitPocComponent),
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
];
