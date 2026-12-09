import {
  ViewChild,
  ElementRef,
  Input,
  Output,
  EventEmitter,
  OnInit,
  Component,
  ViewEncapsulation,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { FileHandlerService, HPacketField, HProjectService } from 'core';
import { Subject } from 'rxjs';
import moment from 'moment';
import { ColumnWidths, getColumnWidth, getTableMinWidth } from '../hyt-column-resize/column-widths';

export interface TableHeader {
  value: string;
  type?: HPacketField.TypeEnum;
  label?: string;
}

enum TableStatus {
  Error = -2,
  NoData = -1,
  LoadingChunkData = 0,
  ShowData = 1,
  DataEnd = 2,
  LimitReached = 3
}

@Component({
    selector: 'hyt-infinite-scrolling-table',
    templateUrl: './hyt-infinite-scrolling-table.component.html',
    styleUrls: ['./hyt-infinite-scrolling-table.component.css'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class HytInfiniteScrollingTableComponent implements OnInit {

  tableStatus: TableStatus = TableStatus.NoData;

  @Input()
  dataSource: Subject<any[]>;

  @Input()
  headers: TableHeader[] = [];

  @Input()
  dataLimit = 0;

  readonly columnWidths = input<ColumnWidths>({});
  readonly columnWidthsChange = output<ColumnWidths>();
  private readonly widths = linkedSignal(() => this.columnWidths());

  tableData = [];
  startToLoadData = 200;
  totalRows = 0;
  chunk = 0;

  @ViewChild('tableContainer') private tableContainer: ElementRef;

  @Output()
  dataRequest: EventEmitter<any> = new EventEmitter<any>();

  constructor(
    private hProjectsService: HProjectService,
    private fileHandlerService: FileHandlerService,
  ) { }

  ngOnInit(): void {
    this.dataSource.subscribe((data) => {

      this.tableData = this.tableData.concat(data);
      this.tableStatus = TableStatus.ShowData;

      if(this.tableData.length >= this.dataLimit) {
        this.tableData = this.tableData.slice(0, this.dataLimit);
        this.tableStatus = TableStatus.LimitReached;
      }
      if(this.tableData.length >= this.totalRows) {
        this.tableData = this.tableData.slice(0, this.totalRows);
        this.tableStatus = TableStatus.DataEnd;
      }

    }, err => {
        this.tableStatus = TableStatus.Error;
    });
  }

  retrieveFile(queryData) {
    return this.hProjectsService.scanHProject(
      queryData.projectId,
      queryData.packetId,
      queryData.fieldId,
      queryData.timestamp,
      queryData.timestamp +1
    );
  }

  openFile(queryData) {
    if (!queryData.projectId || !queryData.packetId || !queryData.fieldId || !queryData.timestamp) {
      return;
    }
    // open popup before file download to prevent blocked popup
    const fileWindow = window.open('', '_blank');
    this.retrieveFile(queryData).subscribe(
      res => this.fileHandlerService.openFile(res, queryData.mimeType, fileWindow)
    );
  }

  downloadFile(queryData) {
    if (!queryData.projectId || !queryData.packetId || !queryData.fieldId || !queryData.timestamp) {
      return;
    }
    this.retrieveFile(queryData).subscribe(
      res => this.fileHandlerService.downloadFile(res, moment(queryData.timestamp).format('YYYY-MM-DD HH:mm:ss'), queryData.mimeType)
    );
  }

  updateData() {
    if (this.totalRows === 0) {
      this.tableStatus = TableStatus.NoData;
      return;
    }
    if(this.tableData.length > this.totalRows) {

    }
    this.tableStatus = TableStatus.LoadingChunkData;
    this.dataRequest.emit(this.chunk);
    this.chunk++;
  }

  resetTable(numRow: number) {
    this.tableData = [];
    this.totalRows = +numRow;
    this.chunk = 0;
    this.updateData();
  }

  onScroll() {
    if (this.tableStatus !== TableStatus.ShowData) {
      return;
    }
    const offsetHeight = this.tableContainer.nativeElement.offsetHeight;
    const scrollTop = this.tableContainer.nativeElement.scrollTop;
    const scrollHeight = this.tableContainer.nativeElement.scrollHeight;

    const scrollToBottom = scrollHeight - scrollTop - offsetHeight;

    if (scrollToBottom < this.startToLoadData) {
      this.updateData();
    }
  }

  getColumnWidth(index: number): number | null {
    return getColumnWidth(this.headers, this.widths(), index);
  }

  getTableMinWidth(): number {
    return getTableMinWidth(this.headers, this.widths());
  }

  onColumnResize(header: TableHeader, width: number): void {
    this.widths.update(widths => ({ ...widths, [header.value]: width }));
  }

  onColumnResizeEnd(): void {
    this.columnWidthsChange.emit(this.widths());
  }

}
