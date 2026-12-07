import { TestBed } from '@angular/core/testing';
import { UserSiteSettingService } from './user-site-setting.service';

describe('UserSiteSettingService', () => {
  let service: UserSiteSettingService;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify({ username: 'jdoe' }));
    TestBed.configureTestingModule({});
    service = TestBed.inject(UserSiteSettingService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('uses the default settings when nothing is stored', () => {
    service.load();

    expect(service.notificationActive()).toBe(true);
    expect(service.defaultProjectsDashboardDataSource()).toBe('REALTIME');
    expect(service.defaultAreasDashboardDataSource()).toBe('REALTIME');
    expect(service.lastHdDashboardDataSource()).toBe('REALTIME');
    expect(service.lastDashboardProjectId()).toBeNull();
  });

  it('loads the settings stored for the logged user', () => {
    localStorage.setItem('jdoe_settings', JSON.stringify({
      notificationActive: false,
      defaultAreasDashboardDataSource: 'OFFLINE',
    }));

    service.load();

    expect(service.notificationActive()).toBe(false);
    expect(service.defaultAreasDashboardDataSource()).toBe('OFFLINE');
    expect(service.defaultProjectsDashboardDataSource()).toBe('REALTIME');
  });

  it('ignores stored settings that are not valid JSON', () => {
    localStorage.setItem('jdoe_settings', '{not json');

    service.load();

    expect(service.notificationActive()).toBe(true);
  });

  it('saves the changes and keeps the stored values it does not know', () => {
    localStorage.setItem('jdoe_settings', JSON.stringify({ confirmDeleteWidgetIdsDismissed: [3] }));
    service.load();

    service.update({ lastHdDashboardDataSource: 'OFFLINE', lastDashboardProjectId: 42 });

    expect(service.lastHdDashboardDataSource()).toBe('OFFLINE');
    expect(service.lastDashboardProjectId()).toBe(42);
    const stored = JSON.parse(localStorage.getItem('jdoe_settings') ?? '{}');
    expect(stored.lastHdDashboardDataSource).toBe('OFFLINE');
    expect(stored.lastDashboardProjectId).toBe(42);
    expect(stored.confirmDeleteWidgetIdsDismissed).toEqual([3]);
  });

  it('toggles the notifications', () => {
    service.load();

    service.toggleNotification();

    expect(service.notificationActive()).toBe(false);
    expect(JSON.parse(localStorage.getItem('jdoe_settings') ?? '{}').notificationActive).toBe(false);
  });

  it('goes back to the default settings on clear', () => {
    localStorage.setItem('jdoe_settings', JSON.stringify({ notificationActive: false }));
    service.load();

    service.clear();

    expect(service.notificationActive()).toBe(true);
  });

  it('does not save anything without a logged user', () => {
    localStorage.removeItem('user');

    service.update({ notificationActive: false });

    expect(service.notificationActive()).toBe(false);
    expect(localStorage.length).toBe(0);
  });
});
