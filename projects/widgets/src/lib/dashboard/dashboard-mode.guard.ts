import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Dashboard, UserSiteSettingService } from 'core';
import { DASHBOARD_MODES } from './model/dashboard-mode';

/** Completes the dashboard URL: adds the last project id if missing and available, then the default mode */
export const dashboardModeGuard: CanActivateFn = (route) => {
  const userSiteSettingService = inject(UserSiteSettingService);

  const commands = route.url.map(segment => segment.path);
  if (!route.paramMap.has('projectId')) {
    const lastProjectId = userSiteSettingService.lastDashboardProjectId();
    if (!lastProjectId) {
      return true;
    }
    commands.push(String(lastProjectId));
  }

  const datasource = getDefaultDatasource(route.routeConfig?.path ?? '', userSiteSettingService);
  return inject(Router).createUrlTree(['/', ...commands, DASHBOARD_MODES[datasource]]);
};

function getDefaultDatasource(path: string, userSiteSettingService: UserSiteSettingService): Dashboard.DashboardTypeEnum {
  if (path.startsWith('areas/')) {
    return userSiteSettingService.defaultAreasDashboardDataSource();
  }
  if (path.startsWith('hdevice/')) {
    return userSiteSettingService.lastHdDashboardDataSource();
  }
  return userSiteSettingService.defaultProjectsDashboardDataSource();
}
