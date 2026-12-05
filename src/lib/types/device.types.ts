export interface IDevice {
    _id: string;
    userId: string;
    name: string;
    token: string;
    consentGranted: boolean;
    consentAt: Date | null;
    lastSeen: Date | null;
    isActive: boolean;
    platform: 'ios' | 'android' | 'web' | 'other';
    createdAt: Date;
    updatedAt: Date;
}

export interface ILocationEvent {
    _id: string;
    deviceId: string;
    userId: string;
    latitude: number;
    longitude: number;
    accuracy: number | null;
    altitude: number | null;
    speed: number | null;
    heading: number | null;
    timestamp: Date;
    createdAt: Date;
}

export type DeviceSummary = Pick<
    IDevice,
    '_id' | 'name' | 'platform' | 'isActive' | 'consentGranted' | 'lastSeen'
>;
