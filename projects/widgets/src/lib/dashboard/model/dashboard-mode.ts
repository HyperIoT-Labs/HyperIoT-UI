import { Dashboard } from 'core';

export const DASHBOARD_MODES = {
  REALTIME: 'realtime',
  OFFLINE: 'offline',
} as const satisfies Record<Dashboard.DashboardTypeEnum, string>;

export function getDashboardTypeByMode(mode: string | null): Dashboard.DashboardTypeEnum | undefined {
  return (Object.keys(DASHBOARD_MODES) as Dashboard.DashboardTypeEnum[])
    .find(type => DASHBOARD_MODES[type] === mode);
}
