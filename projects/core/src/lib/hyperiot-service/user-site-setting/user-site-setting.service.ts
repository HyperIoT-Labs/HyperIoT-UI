import { Injectable, computed, inject, signal } from '@angular/core';
import { Dashboard } from '../../hyperiot-client/hyt-api/api-module/model/dashboard';
import { Logger } from '../hyperiot-logger/logger';
import { LoggerService } from '../hyperiot-logger/logger.service';

/** Preferences of the logged user, saved in localStorage under `<username>_settings` */
export interface UserSiteSetting {
  notificationActive: boolean;
  defaultProjectsDashboardDataSource: Dashboard.DashboardTypeEnum;
  defaultAreasDashboardDataSource: Dashboard.DashboardTypeEnum;
  lastHdDashboardDataSource: Dashboard.DashboardTypeEnum;
  lastDashboardProjectId: number | null;
}

const DEFAULT_SETTINGS: Readonly<UserSiteSetting> = {
  notificationActive: true,
  defaultProjectsDashboardDataSource: Dashboard.DashboardTypeEnum.REALTIME,
  defaultAreasDashboardDataSource: Dashboard.DashboardTypeEnum.REALTIME,
  lastHdDashboardDataSource: Dashboard.DashboardTypeEnum.REALTIME,
  lastDashboardProjectId: null,
};

@Injectable({
  providedIn: 'root'
})
export class UserSiteSettingService {
  private readonly logger = new Logger(inject(LoggerService));

  private readonly settings = signal<UserSiteSetting>(DEFAULT_SETTINGS);

  readonly notificationActive = computed(() => this.settings().notificationActive);
  readonly defaultProjectsDashboardDataSource = computed(() => this.settings().defaultProjectsDashboardDataSource);
  readonly defaultAreasDashboardDataSource = computed(() => this.settings().defaultAreasDashboardDataSource);
  readonly lastHdDashboardDataSource = computed(() => this.settings().lastHdDashboardDataSource);
  readonly lastDashboardProjectId = computed(() => this.settings().lastDashboardProjectId);

  constructor() {
    this.logger.registerClass('UserSiteSettingService');
  }

  load(): void {
    this.settings.set({ ...DEFAULT_SETTINGS, ...this.readStoredSettings() });
  }

  clear(): void {
    this.settings.set(DEFAULT_SETTINGS);
  }

  update(changes: Partial<UserSiteSetting>): void {
    this.settings.update(settings => ({ ...settings, ...changes }));

    const key = this.getStorageKey();
    if (!key) {
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify({ ...this.readStoredSettings(), ...this.settings() }));
    } catch (error) {
      this.logger.error('Cannot save the user settings', error);
    }
  }

  toggleNotification(): void {
    this.update({ notificationActive: !this.notificationActive() });
  }

  private getStorageKey(): string | null {
    try {
      const user: unknown = JSON.parse(localStorage.getItem('user') ?? 'null');
      const username = (user as { username?: unknown } | null)?.username;
      return typeof username === 'string' && username ? `${username}_settings` : null;
    } catch {
      return null;
    }
  }

  private readStoredSettings(): Partial<UserSiteSetting> {
    const key = this.getStorageKey();
    if (!key) {
      return {};
    }
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      return typeof value === 'object' && value !== null ? value as Partial<UserSiteSetting> : {};
    } catch {
      return {};
    }
  }
}
