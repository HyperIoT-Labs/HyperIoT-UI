import { BodyMap, BodyMapAssociation } from '../../../dashboard/widget-settings-dialog/bodymap-settings/bodymap.model';
import { DefibrillatorSettings } from '../../../dashboard/widget-settings-dialog/defibrillator-settings/defibrillator-settings.model';
import { HPacket, HPacketField } from 'core';
import { ColumnWidths } from 'components';
import { DataSimulatorSettings } from '../../../dashboard/widget-settings-dialog/data-simulator-settings/data-simulator.models';
import { ProductionTargetSettings } from '../../../dashboard/widget-settings-dialog/production-target-settings/production-target.model';
import FieldRules = DataSimulatorSettings.FieldRules;
import type { BaseWidgetComponent } from '../base-widget.component';
import { LineTypes } from '../../../dashboard/model/line.model';

export interface WidgetConfig {
    id?: number
    entityVersion?: number;
    // layout on the dashboard grid (columns/rows units)
    x: number;
    y: number;
    cols: number;
    rows: number;
    projectId?: number;
    name?: string;
    type?: string;
    dataUrl?: string;
    dataTableUrl?: string;
    packetId?: number;
    config?: ConfigModel;
    instance?: BaseWidgetComponent;
}

export interface InternalConfigModel {
    [key: string]: any;
}

export interface ConfigModel {
    internalConfig?: InternalConfigModel;
    svgImage?: string;
    packetId?: number; // TODO più pacchetti???
    packetFields?: any[];  // TODO FIX use proper type (correct type should be { [fieldId: number]: string; })
    fieldAliases?: FieldAliases;
    fieldTypes?: FieldTypes;
    fieldLineSettings?: FieldLineSettings;
    fieldFileMimeTypes?: FieldFileMimeTypes;
    fieldUnitConversions?: FieldUnitConversion;
    fieldCustomConversions?: FieldRules;
    timeAxisRange?: number;
    maxDataPoints?: number;
    timeWindow?: number;
    seriesConfig?: SeriesConfigModel[];
    timestampFieldName?: string;
    packetUnitsConversion?: any;
    maxLogLines?: number;
    refreshIntervalMillis?: number;
    musclesMap?: BodyMapAssociation[]; // TODO separare da generic ConfigModel
    bodyMap?: BodyMap; // TODO separare da generic ConfigModel
    hProjectAlgorithmId?: any; // TODO separare da generic ConfigModel
    outputFields?: any; // TODO separare da generic ConfigModel
    colors?: any; // the key is the field and the value is the selected color
    textColor?: string; // TODO separare da generic ConfigModel
    bgColor?: 'dark' | 'bright';
    defibrillator?: DefibrillatorSettings.DefibrillatorSettings;
    dataSimulatorSettings?: DataSimulatorSettings.DataSimulatorSettings;
    productionTargetSettings?: ProductionTargetSettings.ProductionTargetSettings;
    fieldValuesMapList?: FieldValuesMapList;
    dynamicLabels?: DynamicLabels;
    fitToTimeline?: boolean;
    threshold?: {
        thresholdActive: boolean;
        thresholds?: Threshold[];
    }
    trend?: {
        trendActive : boolean;
        trend?: Trend;
    }
    maxValue?: number;
    steps?: Step[];
    title?: {
        text: string;
        fontSize: number;
    }
    columnWidths?: ColumnWidths;
}

export interface Step {
    range: [number, number],
    color: string;
}

export interface Threshold {
    id: string;
    rule?: string;
    line: {
        color: string;
        thickness: number;
        type: string;
    }
}

export interface Trend {
    fieldId: number;
    fieldName: string;
    line: {
        color: string;
        thickness: number;
        type: string;
    }
}

export interface FieldUnitConversion {
    [fieldId: number]: {
        convertFrom: string;
        convertTo: string;
        decimals: number;
        options: any[];
        conversionCustomLabel: string;
    };
}

export class FieldAliases {
    [fieldId: number]: string;
}

export class FieldFileMimeTypes {
    [fieldId: number]: string;
}

export class FieldTypes {
    [fieldId: number]: HPacketField.TypeEnum;
}

export class FieldValuesMapList {
    [fieldId: number]: FieldValuesMap;
}

export class DynamicLabels {
    packet: { [id: number]: HPacket; };
    packetOption: { [id: number]: number; };
    field: { [id: number]: { fieldId: number, fieldName: string }; };
    fieldOptions: { [id: number]: HPacketField };
}

export class FieldValuesMap {
    defaultValue: string;
    valuesMap: FieldValueMap[];
}

export class FieldValueMap {
    value: any;
    output: {
        mappedValue: string;
        color?: string;
        bgcolor?: string;
        icon?: string;
    }
}

export class LineSettings {
    color: string;
    thickness: number;
    type: LineTypes;
}

export interface FieldLineSettings {
    [fieldId: number]: LineSettings;
}

export interface SeriesConfigModel {
    series?: string;
    seriesConfig?: {
        [n: string]: { series: string };
    };
    config?: {
        fill?: string;
        line?: {
            shape?: string;
        }
    };
    layout?: {
        title?: {
            font?: {
                size?: number;
                color?: string;
            },
            xref?: string;
            yref?: string;
            x?: number;
            y?: number;
            pad?: {
                t?: number;
                l?: number
            };
            text?: string;
        };
    };
}

export interface WidgetAction {
    widget: WidgetConfig;
    action: string;
    value?: any;
}

export enum AutoUpdateConfigStatus {
    UNNECESSARY = 'UNNECESSARY',
    SUCCESS = 'SUCCESS',
    ERROR = 'ERROR',
}

export interface ConfigButtonWidget {
    showClose?: boolean,
    showSettings?: boolean,
    showPlay?: boolean,
    showRefresh?: boolean,
    showTable?: boolean,
    hideFullScreen?: boolean,
    showSave?: boolean
}
