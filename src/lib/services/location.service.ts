import mongoose from 'mongoose';
import {
    findDeviceByToken,
    updateDeviceConsent,
    updateDeviceLastSeen,
} from '@/lib/repositories/device.repository';
import {
    createLocationEvent,
    getLatestLocationForDevice,
    getLocationHistory,
} from '@/lib/repositories/location.repository';
import { ForbiddenError, UnauthorizedError } from '@/lib/types/api.types';
import { PushLocationInput } from '@/lib/validations/device.schema';
import { ILocationEvent } from '@/lib/types/device.types';

function toILocationEvent(doc: {
    _id: unknown;
    deviceId: unknown;
    userId: unknown;
    latitude: number;
    longitude: number;
    accuracy: number | null;
    altitude: number | null;
    speed: number | null;
    heading: number | null;
    timestamp: Date;
    createdAt: Date;
}): ILocationEvent {
    return {
        _id: String(doc._id),
        deviceId: String(doc.deviceId),
        userId: String(doc.userId),
        latitude: doc.latitude,
        longitude: doc.longitude,
        accuracy: doc.accuracy,
        altitude: doc.altitude,
        speed: doc.speed,
        heading: doc.heading,
        timestamp: doc.timestamp,
        createdAt: doc.createdAt,
    };
}

export async function pushLocation(
    deviceToken: string,
    input: PushLocationInput
): Promise<ILocationEvent> {
    const device = await findDeviceByToken(deviceToken);
    if (!device) throw new UnauthorizedError('Invalid device token');
    if (!device.isActive) throw new ForbiddenError('Device is not active');
    if (!device.consentGranted)
        throw new ForbiddenError('Location sharing consent has not been granted for this device');

    const [event] = await Promise.all([
        createLocationEvent({ deviceId: String(device._id), userId: String(device.userId), input }),
        updateDeviceLastSeen(String(device._id)),
    ]);

    return toILocationEvent(event);
}

export async function getDeviceStatusByToken(deviceToken: string) {
    const device = await findDeviceByToken(deviceToken);
    if (!device) throw new UnauthorizedError('Invalid device token');
    return {
        name: device.name,
        platform: device.platform,
        isActive: device.isActive,
        consentGranted: device.consentGranted,
        lastSeen: device.lastSeen,
    };
}

export async function setDeviceConsentByToken(deviceToken: string, granted: boolean) {
    const device = await findDeviceByToken(deviceToken);
    if (!device) throw new UnauthorizedError('Invalid device token');
    if (!device.isActive) throw new ForbiddenError('Device is not active');
    const updated = await updateDeviceConsent(String(device._id), granted);
    return {
        name: updated?.name ?? device.name,
        platform: updated?.platform ?? device.platform,
        isActive: updated?.isActive ?? device.isActive,
        consentGranted: updated?.consentGranted ?? granted,
        lastSeen: updated?.lastSeen ?? device.lastSeen,
    };
}

export async function getLastLocation(
    userId: string,
    deviceId: string
): Promise<ILocationEvent | null> {
    if (!mongoose.Types.ObjectId.isValid(deviceId)) return null;
    const event = await getLatestLocationForDevice(deviceId);
    if (!event) return null;
    if (String(event.userId) !== userId) throw new ForbiddenError();
    return toILocationEvent(event);
}

export async function getHistory(params: {
    userId: string;
    deviceId: string;
    from?: Date;
    to?: Date;
    limit?: number;
}): Promise<ILocationEvent[]> {
    if (!mongoose.Types.ObjectId.isValid(params.deviceId)) return [];
    const events = await getLocationHistory({
        deviceId: params.deviceId,
        from: params.from,
        to: params.to,
        limit: params.limit,
    });
    // Ensure caller owns these events
    const filtered = events.filter((e) => String(e.userId) === params.userId);
    return filtered.map(toILocationEvent);
}
