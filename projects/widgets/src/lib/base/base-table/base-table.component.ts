import { Directive, Injector, signal } from '@angular/core';
import { ColumnWidths } from 'components';
import { LoggerService } from 'core';
import { BaseWidgetComponent } from '../base-widget/base-widget.component';

@Directive()
export abstract class BaseTableComponent extends BaseWidgetComponent {

  readonly columnWidths = signal<ColumnWidths>({});
  readonly columnWidthsChanged = signal(false);

  constructor(
    injector: Injector,
    protected loggerService: LoggerService
  ) {
    super(injector, loggerService);
  }

  configure(): void {
    if (!this.columnWidthsChanged()) {
      this.columnWidths.set({ ...this.widget.config?.columnWidths });
    }
    this.widgetAction.emit({ widget: this.widget, action: 'widget:ready' });
  }

  onColumnWidthsChange(columnWidths: ColumnWidths): void {
    this.columnWidths.set(columnWidths);
    this.columnWidthsChanged.set(true);
  }

  saveColumnWidths(): void {
    this.applyUnsavedChanges();
    this.widgetAction.emit({ widget: this.widget, action: 'widget:save' });
  }

  override hasUnsavedChanges(): boolean {
    return this.columnWidthsChanged();
  }

  override applyUnsavedChanges(): void {
    this.widget.config ??= {};
    this.widget.config.columnWidths = this.columnWidths();
    this.columnWidthsChanged.set(false);
  }

  override restoreUnsavedChanges(): void {
    this.columnWidthsChanged.set(true);
  }

  hasColumnWidths(): boolean {
    return Object.keys(this.columnWidths()).length > 0;
  }

  resetColumnWidths(): void {
    delete this.widget.config?.columnWidths;
    this.columnWidths.set({});
    this.columnWidthsChanged.set(false);
  }

}
