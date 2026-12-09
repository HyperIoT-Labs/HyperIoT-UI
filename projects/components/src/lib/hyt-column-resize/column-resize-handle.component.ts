import { ChangeDetectionStrategy, Component, ElementRef, inject, output, signal } from '@angular/core';
import { MIN_COLUMN_WIDTH } from './column-widths';

/** Resizes, by dragging, the column of the header cell that contains it */
@Component({
  selector: 'hyt-column-resize-handle',
  template: '',
  styleUrl: './column-resize-handle.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.resizing]': 'resizing()',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerEnd()',
    '(pointercancel)': 'onPointerEnd()',
  },
})
export class ColumnResizeHandleComponent {
  /** Emits the new width of the column while it is resized */
  readonly resize = output<number>();
  readonly resizeEnd = output<void>();

  protected readonly resizing = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private dragStart: { x: number; width: number } | null = null;

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    this.host.nativeElement.setPointerCapture(event.pointerId);
    const columnWidth = this.host.nativeElement.parentElement?.getBoundingClientRect().width ?? 0;
    this.dragStart = { x: event.clientX, width: columnWidth };
    this.resizing.set(true);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.dragStart) {
      const width = this.dragStart.width + event.clientX - this.dragStart.x;
      this.resize.emit(Math.round(Math.max(MIN_COLUMN_WIDTH, width)));
    }
  }

  protected onPointerEnd(): void {
    if (this.dragStart) {
      this.dragStart = null;
      this.resizing.set(false);
      this.resizeEnd.emit();
    }
  }
}
