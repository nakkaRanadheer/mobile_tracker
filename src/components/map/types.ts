import { ILocationEvent } from '@/lib/types/device.types';

export type MapProvider = 'google' | 'leaflet';

export interface MapViewProps {
    location: ILocationEvent | null;
    history?: ILocationEvent[];
    deviceName?: string;
    address?: string;
    accuracyLabel?: string;
    selectedIndex?: number | null;
    onSelectPoint?: (event: ILocationEvent, index: number) => void;
    minHeight?: string;
}
