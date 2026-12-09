import { Component, viewChild } from '@angular/core';
import { Observable } from 'rxjs';
import { DashboardComponent } from 'widgets';

@Component({
    selector: 'hyt-dash',
    templateUrl: './dash.component.html',
    styleUrls: ['./dash.component.scss'],
    standalone: false
})
export class DashComponent {
  private readonly dashboard = viewChild.required(DashboardComponent);

  hasUnsavedChanges(): boolean {
    return this.dashboard().hasUnsavedChanges();
  }

  saveUnsavedChanges(): Observable<unknown> {
    return this.dashboard().saveUnsavedChanges();
  }
}
