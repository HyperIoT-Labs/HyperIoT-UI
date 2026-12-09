import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { DialogService } from 'components';
import { catchError, map, of, switchMap } from 'rxjs';
import { SaveChangesDialogComponent } from 'src/app/components/dialogs/save-changes-dialog/save-changes-dialog.component';
import { DashComponent } from './dash.component';

export const dashUnsavedChangesGuard: CanDeactivateFn<DashComponent> = (component) => {
  if (!component.hasUnsavedChanges()) {
    return true;
  }

  const { dialogRef } = inject(DialogService).open(SaveChangesDialogComponent, {
    data: {
      title: $localize`:@@HYT_admin_unsaved_title:Discard changes?`,
      // column widths are the only unsaved changes for now: update the message if other widgets get them
      message: $localize`:@@HYT_dashboard_unsaved_column_widths:Some table column widths have not been saved.`,
    },
  });
  return dialogRef.afterClosed().pipe(
    switchMap((result) => {
      if (result === 'save') {
        return component.saveUnsavedChanges().pipe(
          map(() => true),
          catchError(() => of(false)),
        );
      }
      return of(result === 'discard');
    }),
  );
};
