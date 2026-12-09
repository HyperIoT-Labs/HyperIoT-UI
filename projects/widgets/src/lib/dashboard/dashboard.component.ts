import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
  ViewEncapsulation,
  inject,
  viewChild
} from '@angular/core';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { ConfirmDialogService, DialogService, HytSelectComponent } from 'components';
import {
  AlgorithmOfflineDataService,
  Area,
  Area_Service,
  Dashboard, HDevice,
  HDevicesService,
  HProject,
  Logger,
  LoggerService,
  OfflineDataService,
  UserSiteSettingService
} from 'core';
import { debounceTime, delay, Observable, PartialObserver, Subject, Subscription, takeUntil, tap } from 'rxjs';
import { AddWidgetDialogComponent } from './add-widget-dialog/add-widget-dialog.component';
import { DashboardConfigService } from './dashboard-config.service';
import { DashboardViewComponent } from './dashboard-view/dashboard-view.component';
import { DashboardPreset, DashboardPresetModel } from './model/dashboard.model';
import { DashboardEventService } from './services/dashboard-event.service';
import { DashboardEvent } from './services/dashboard-event.model';
import ExtractDataFromUrl = DashboardEvent.ExtractDataFromUrl;
import { DefaultTimelineRange } from './model/dashboardTimelineDefaultRange';
import { DASHBOARD_MODES, getDashboardTypeByMode } from './model/dashboard-mode';

enum PageStatus {
  Loading = 0,
  Standard = 1,
  New = 2,
  Error = -1
}

enum TopologyStatus {
  Off = -1,
  Loading = 0,
  Activated = 1,
  On = 2
}

interface HytSelectOption extends HProject {
  label: string;
  value?: number;
  entityModifyDate?: any;
}

const { REALTIME, OFFLINE } = Dashboard.DashboardTypeEnum;

@Component({
    selector: 'hyperiot-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class DashboardComponent implements OnInit, OnDestroy {
  @ViewChild(DashboardViewComponent)
  dashboardView: DashboardViewComponent;

  private readonly projectSelect = viewChild(HytSelectComponent);

  timelineDefaultRange: DefaultTimelineRange = null;

  widgetLayoutReady = false;

  /** Subject for manage the open subscriptions */
  protected ngUnsubscribe: Subject<void> = new Subject<void>();

  dashboardList: Dashboard[] = [];

  hProjectList: HProject[] = [];

  hProjectListOptions: HytSelectOption[] = [];

  PageStatus = PageStatus;

  pageStatus: PageStatus = PageStatus.Loading;

  @Input() signalIsOn = true;

  streamIsOn = true;

  dataRecordingIsOn = false;

  eventNotificationIsOn = true;

  dataRecordingStatus = TopologyStatus.Off;

  idProjectSelected: number | undefined = undefined;

  currentDashboardId: number;

  currentDashboard: Dashboard;

  currentDashboardType: Dashboard.DashboardTypeEnum;

  recordStateInLoading = true;

  updateRecordingInterval;

  upTimeSec;

  packetsInDashboard: number[] = [];

  areaId: number | undefined = undefined;
  hDeviceId: number | undefined = undefined;
  areaPath: Area[];
  showAreas = false;
  areaListOptions = [] as any[];
  selectedAreaId: number;

  showHDevice = false;
  hDeviceListOptions = [] as any[];
  selectedHDeviceId: number;
  currentDevice: HDevice;
  currentDeviceTooltip: string;
  deviceAreaId: number;

  @Input() debug = false;

  subProjectList: Subscription;
  subTopologyStatus: Subscription;

  /**
   * It checks when offline data have been loaded
   */
  offlineWidgetStatus: PageStatus;

  @Input() enableAddWidget: boolean | undefined = undefined;
  @Input() enableProjectSelection: boolean | undefined = undefined;
  @Input() enableProjectEdit: boolean | undefined = undefined;
  @Input() enableTopologyToolbar: boolean | undefined = undefined;
  @Input() enableStreamControl: boolean | undefined = undefined;
  @Input() enableOnlineOffline: boolean | undefined = undefined;
  @Input() enableBreadcrumb: boolean | undefined = undefined;
  @Input() presetPermission: DashboardPreset = 'full';

  dashboardPreset: DashboardPresetModel = {
    readonly: {
      enableAddWidget: false,
      enableProjectSelection: false,
      enableProjectEdit: false,
      enableTopologyToolbar: false,
      enableStreamControl: false,
      enableOnlineOffline: false,
      enableBreadcrumb: false
    },
    minimal: {
      enableAddWidget: false,
      enableProjectSelection: false,
      enableProjectEdit: false,
      enableTopologyToolbar: true,
      enableStreamControl: true,
      enableOnlineOffline: true,
      enableBreadcrumb: false
    },
    full: {
      enableAddWidget: true,
      enableProjectSelection: true,
      enableProjectEdit: true,
      enableTopologyToolbar: true,
      enableStreamControl: true,
      enableOnlineOffline: true,
      enableBreadcrumb: false
    }
  };

  private logger: Logger;

  private readonly userSiteSettingService = inject(UserSiteSettingService);

  /** Project/area/device of the loaded dashboard */
  private loadedDashboardKey: string | undefined;

  constructor(
    private dashboardConfigService: DashboardConfigService,
    private offlineDataService: OfflineDataService,
    private algorithmOfflineDataService: AlgorithmOfflineDataService,
    private areaService: Area_Service,
    private hDeviceService: HDevicesService,
    private dialogService: DialogService,
    private confirmDialogService: ConfirmDialogService,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private cd: ChangeDetectorRef,
    private loggerService: LoggerService,
    private dashboardEvent: DashboardEventService,
  ) {
    this.offlineWidgetStatus = PageStatus.Standard;
    this.logger = new Logger(this.loggerService);
    this.logger.registerClass(DashboardComponent.name);
  }

  ngOnInit() {
    this.showAreas = this.activatedRoute.snapshot.routeConfig.path.startsWith('areas/');
    this.showHDevice = this.activatedRoute.snapshot.routeConfig.path.startsWith('hdevice/');

    this.offlineDataService.countEventSubject.subscribe(res => {
      this.offlineWidgetStatus = res;
    });

    // reused by the router when only the params change
    this.activatedRoute.paramMap
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe(params => this.onRouteParamsChange(params));

    this.applyPreset();
  }

  private onRouteParamsChange(params: ParamMap) {
    const datasource = getDashboardTypeByMode(params.get('mode'));
    this.idProjectSelected = +params.get('projectId') || null;
    if (this.showAreas) {
      this.areaId = +params.get('areaId');
    } else if (this.showHDevice) {
      this.hDeviceId = +params.get('hDeviceId');
    }

    if (params.has('mode') && !datasource) {
      // unknown mode: the guard picks the default
      this.navigateToDashboard(undefined, true);
      return;
    }

    const dashboardKey = `${this.idProjectSelected}/${this.areaId}/${this.hDeviceId}`;
    if (dashboardKey === this.loadedDashboardKey) {
      // only the mode changed
      this.loadDashboardByUrl(datasource);
      return;
    }
    this.loadedDashboardKey = dashboardKey;

    if (this.showAreas) {
      this.areaService.getAreaPath(this.areaId).subscribe((areas: Area[]) => {
        this.areaPath = areas;
        this.loadDashboardByUrl(datasource);
      });
    } else if (this.showHDevice) {
      // extract data from previous url
      const prevUrlParameterData: ExtractDataFromUrl = this.dashboardEvent.extractDataFromUrl();
      /// if type is area, then set deviceAreaId, this is used to show the button to back to the area
      if (prevUrlParameterData && prevUrlParameterData.type === 'area') {
        this.deviceAreaId = +prevUrlParameterData.id;
      }
      this.hDeviceService.findHDevice(this.hDeviceId).subscribe((hDevice: HDevice) => {
        if (hDevice) {
          this.currentDevice = hDevice;
          // TODO: terminate tooltip
          /*            this.currentDeviceTooltip = `
                      Brand: ${hDevice.brand}
                      Model: ${hDevice.model}
                      Firmware ver.: ${hDevice.firmwareVersion}
                      SW ver.: ${hDevice.softwareVersion}
                      Device id: ${hDevice.id}
                    `;*/
        }
        this.loadDashboardByUrl(datasource);
      });
    } else {
      // projects dashboards
      this.packetsInDashboard = [];
      this.recordStateInLoading = true;
      if (datasource && this.hProjectList.some(hProject => hProject.id === this.idProjectSelected)) {
        // project list already loaded
        this.loadDashboardByUrl(datasource);
      } else {
        this.getProjectList(datasource);
      }
    }
  }

  ngOnDestroy() {
    this.stopTopologyPolling();

    if (this.ngUnsubscribe) {
      this.ngUnsubscribe.next();
    }

  }

  private loadDashboardByDatasource(defaultDatasource: Dashboard.DashboardTypeEnum) {
    this.pageStatus = PageStatus.Loading;

    switch (defaultDatasource) {
      case REALTIME:
        this.signalIsOn = true;
        this.startTopologyPolling();
        this.getRealTimeDashboard();
        break;

      case OFFLINE:
        this.signalIsOn = false;
        this.stopTopologyPolling();
        this.getOfflineDashboard();
        break;
    }
  }

  private loadDashboardByUrl(datasource: Dashboard.DashboardTypeEnum) {
    if (this.showHDevice) {
      this.userSiteSettingService.update({ lastHdDashboardDataSource: datasource });
    } else if (!this.showAreas) {
      this.userSiteSettingService.update({ lastDashboardProjectId: this.idProjectSelected });
    }

    this.loadDashboardByDatasource(datasource);
  }

  private navigateToDashboard(datasource: Dashboard.DashboardTypeEnum | undefined, replaceUrl = false) {
    let commands: (string | number)[];
    if (this.showAreas) {
      commands = ['/areas', this.idProjectSelected, this.areaId, 'dashboards'];
    } else if (this.showHDevice) {
      commands = ['/hdevice', this.idProjectSelected, this.hDeviceId, 'dashboards'];
    } else {
      commands = ['/dashboards', this.idProjectSelected];
    }
    if (datasource) {
      commands.push(DASHBOARD_MODES[datasource]);
    }
    this.router.navigate(commands, { replaceUrl });
  }

  private startTopologyPolling() {
    this.stopTopologyPolling();
    this.updateTopologyStatus();
    this.updateRecordingInterval = setInterval(() => {
      this.updateTopologyStatus();
    }, 60_000);
  }

  private stopTopologyPolling() {
    clearInterval(this.updateRecordingInterval);
    this.updateRecordingInterval = undefined;
  }

  applyPreset() {
    const preset = this.dashboardPreset[this.presetPermission];
    if (preset) {
      Object.keys(preset).map((el: string) => {
        if (this[el] === undefined) {
          this[el] = preset[el];
        }
      });
    }
  }

  /**
   * Fn called when the user selects a new dashboard from the list
   * @param event
   */
  onSelectChange(event) {
    const defaultDatasource = this.userSiteSettingService.defaultProjectsDashboardDataSource();
    this.router.navigate(['/dashboards', event.value, DASHBOARD_MODES[defaultDatasource]]).then((navigated) => {
      if (!navigated) {
        this.projectSelect()?.formControl.setValue(this.idProjectSelected);
      }
    });
  }

  /**
   * Fn called when the user switches between online/offline dashboards
   * @param event
   */
  changeSignalState(event) {
    this.navigateToDashboard(this.signalIsOn ? OFFLINE : REALTIME);
  }

  changeStreamState(event) {
    this.streamIsOn = !this.streamIsOn;
    this.dashboardEvent.commandEvent.next(this.streamIsOn ? DashboardEvent.Command.PLAY : DashboardEvent.Command.PAUSE);
    this.dashboardView.dashboardLayout.dashboard.forEach((widget) => {
      if (widget?.instance?.toolbar?.config?.showPlay) {
        // handle only with widgets which have play/pause button on their toolbar
        widget.instance.toolbar.play(this.streamIsOn);
      }
    });
  }

  changeTopologyState(event) {
    this.dataRecordingIsOn = event.dataRecordingIsOn;
    this.dashboardEvent.commandEvent.next(this.dataRecordingIsOn ? DashboardEvent.Command.RUN : DashboardEvent.Command.STOP);
    this.dataRecordingStatus = (event.dataRecordingIsOn) ? TopologyStatus.Activated : TopologyStatus.Off;
    this.upTimeSec = event.upTimeSec;
  }

  updateTopologyStatus() {
    this.subTopologyStatus = this.dashboardConfigService.getTopologyStatus(this.idProjectSelected)
      .pipe(
        delay(0),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe(res => {
        if (res !== null && res !== undefined && res.status.toLowerCase() === 'active') {
          this.dataRecordingIsOn = true;
          this.dataRecordingStatus = (this.dataRecordingStatus === 2) ? TopologyStatus.On : TopologyStatus.Activated;
          if (res.uptimeSecs) {
            let seconds = res.uptimeSecs;
            const days = Math.floor(seconds / (3600 * 24));
            seconds -= days * 3600 * 24;
            const hrs = Math.floor(seconds / 3600);
            seconds -= hrs * 3600;
            const mnts = Math.floor(seconds / 60);
            seconds -= mnts * 60;
            this.upTimeSec = days + 'd, ' + hrs + 'h, ' + mnts + 'm';
          } else {
            this.upTimeSec = undefined;
          }
        } else {
          this.dataRecordingIsOn = false;
          this.dataRecordingStatus = TopologyStatus.Off;
          this.upTimeSec = undefined;
        }
        this.recordStateInLoading = false;
      },
        error => {
          this.dataRecordingIsOn = false;
          this.dataRecordingStatus = TopologyStatus.Off;
          this.recordStateInLoading = false;
          this.upTimeSec = undefined;
          this.logger.error(error);
        }
      );
  }

  /**
   * Method that save the current Dashboard
   */
  saveDashboard() {
    this.dashboardView.saveDashboard();
  }

  hasUnsavedChanges(): boolean {
    return this.dashboardView?.dashboardLayout?.hasUnsavedChanges() ?? false;
  }

  saveUnsavedChanges(): Observable<unknown> {
    return this.dashboardView.dashboardLayout.saveUnsavedChanges();
  }

  openWidgetModal() {
    const widgetModalRef = this.dialogService.open(
      AddWidgetDialogComponent,
      {
        data: { signalIsOn: this.signalIsOn },
        backgroundClosable: true,
        height: '600px',
        width: '1024px',
      }
    );
    widgetModalRef.dialogRef.afterClosed().subscribe(res => {
      this.dashboardView?.onWidgetsAdd(res);
    });
  }

  timeLineSelection(event: Date[]) {
    if (event[0] && event[1]) {
      this.offlineDataService.getEventCount(event[0].getTime(), event[1].getTime());
      this.algorithmOfflineDataService.setTimeRange(event[0].getTime(), event[1].getTime());
    } else {
      this.offlineDataService.getEventCountEmpty();
      this.algorithmOfflineDataService.clearTimeRange();
    }
  }

  goToEditProject() {
    this.router.navigateByUrl(`/projects/${this.idProjectSelected}`);
  }

  private getProjectList(datasource: Dashboard.DashboardTypeEnum | undefined) {
    this.subProjectList = this.dashboardConfigService.getProjectsList()
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe(
        res => {
          try {
            this.hProjectList = [...res];
            this.hProjectListOptions = this.hProjectList as HytSelectOption[];
            this.hProjectListOptions.forEach(element => {
              element.label = element.name;
              element.value = element.id;
            });

            this.hProjectListOptions.sort((a: HytSelectOption, b) => {
              if (a.entityModifyDate > b.entityModifyDate) { return -1; }
              if (a.entityModifyDate < b.entityModifyDate) { return 1; }
              return 0;
            });

            if (this.hProjectListOptions.length > 0) {
              const isProjectInList = this.hProjectList.some(hProject => hProject.id === this.idProjectSelected);
              if (datasource && isProjectInList) {
                this.loadDashboardByUrl(datasource);
              } else {
                if (!isProjectInList) {
                  // Fallback to first available project id if idProjectSelected is null or no project matches that id
                  this.idProjectSelected = this.hProjectListOptions[0].id;
                }
                // fix the URL: the params change loads the dashboard
                this.navigateToDashboard(datasource, true);
              }
            } else {
              this.pageStatus = PageStatus.New;
            }

          } catch (error) {
            this.logger.error(error);
            this.pageStatus = PageStatus.Error;
          }

        },
        error => {
          this.pageStatus = PageStatus.Error;
        }

      );
  }

  private getOfflineDashboard() {
    const responseHandler = (res: Dashboard[]) => {
      this.currentDashboard = res[0];
      this.timelineDefaultRange = this.dashboardConfigService.getDefaultRangeFromDashboard(this.currentDashboard);
      this.currentDashboardId = this.currentDashboard?.id;
      this.widgetLayoutReady = false;
      // debounce 500ms to handle multiple packetsInDashboard update
      this.offlineDataService.resetService(this.idProjectSelected).pipe(debounceTime(500)).subscribe(response => {
        // reset packetsInDashboard only if the current packets are different from the old ones
        if (this.packetsInDashboard.sort().join(',') !== [...response].sort().join(',')) {
          this.packetsInDashboard = [...response];
        }
      });
      this.algorithmOfflineDataService.resetService(this.idProjectSelected);
      this.pageStatus = PageStatus.Standard;
    };

    const errorHandler = error => {
      this.pageStatus = PageStatus.Error;
    };

    if (this.showAreas) {
      this.dashboardConfigService.getOfflineDashboardFromArea(this.areaId)
        .pipe(takeUntil(this.ngUnsubscribe))
        .subscribe(responseHandler, errorHandler);
    } else if (this.showHDevice) {
      this.dashboardConfigService.getOfflineDashboardFromHDevice(this.hDeviceId)
        .pipe(takeUntil(this.ngUnsubscribe))
        .subscribe(responseHandler, errorHandler);
    } else {
      this.dashboardConfigService.getOfflineDashboardFromProject(this.idProjectSelected)
        .pipe(takeUntil(this.ngUnsubscribe))
        .subscribe(responseHandler, errorHandler);

    }
  }
  private getRealTimeDashboard() {
    const errorHandler = error => {
      this.logger.error(error);
      this.pageStatus = PageStatus.Error;
    };

    const responseHandler = (dashboardRes: Dashboard[]) => {
      try {
        this.currentDashboard = dashboardRes[0];
        this.timelineDefaultRange = null; // set null timelineDefaultRange for realtime dashboard
        this.currentDashboardId = this.currentDashboard.id;
        this.pageStatus = PageStatus.Standard;
      } catch (error) {
        errorHandler(error);
      }
    };

    if (this.showAreas) {
      this.dashboardConfigService.getRealtimeDashboardFromArea(this.areaId)
        .pipe(takeUntil(this.ngUnsubscribe))
        .subscribe(responseHandler, errorHandler);
    } else if (this.showHDevice) {
      this.dashboardConfigService.getRealtimeDashboardFromHDevice(this.hDeviceId)
        .pipe(takeUntil(this.ngUnsubscribe))
        .subscribe(responseHandler, errorHandler);
    } else {
      // load project realtime Dashboard
      this.dashboardConfigService.getRealtimeDashboardFromProject(this.idProjectSelected)
        .pipe(takeUntil(this.ngUnsubscribe))
        .subscribe(responseHandler, errorHandler);
    }
  }

  topologyResTimeChange(value) {
    if (this.dataRecordingStatus === 1 && value.timeMs >= 0) {
      this.dataRecordingStatus = TopologyStatus.On;
    }
  }

  onDashboardViewEvent(event) {
    if (event === 'widgetsLayout:ready') {
      if (!this.widgetLayoutReady) {
        this.cd.detectChanges();
      }
      this.widgetLayoutReady = true;
    }
  }

  getCurrentProjectData(idProjectSelected: number, name: string): any {
    return this.hProjectList.find(el => el.id === idProjectSelected)[name];
  }

  onDefaultRangeChanged({ defaultTimelineRange, responseHandler }: { defaultTimelineRange: DefaultTimelineRange, responseHandler: PartialObserver<any> }) {
    this.dashboardConfigService.updateDashboardDefaultTimelineRange(this.currentDashboard, defaultTimelineRange)
      .pipe(tap(()=>{
        const dialogRef = this.confirmDialogService.open({
          header: $localize`:@@HYT_success:Success`,
          text:  $localize`:@@HYT_success_saving_default_timeline_range:Default timeline range saved successfully`,
          confirmLabel: $localize`:@@HYT_reload_dashboard:Reload Dashboard`,
          rejectLabel:  $localize`:@@HYT_close_message:Close Message`,
        });
        dialogRef.dialogRef.afterClosed().subscribe(res => {
          if(res && res.result === 'accept') {
            this.loadDashboardByDatasource(Dashboard.DashboardTypeEnum.OFFLINE);
          }
        });
      }))
      .subscribe(responseHandler);
  }
}
