import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { AppIconComponent } from '../shared/ui/app-icon';

@Component({
  selector: 'app-welcome',
  templateUrl: 'welcome.page.html',
  styleUrls: ['welcome.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent, AppIconComponent],
})
export class WelcomePage {
  private readonly router = inject(Router);

  protected async start(): Promise<void> {
    await this.router.navigateByUrl('/activation');
  }
}
