import crypto from 'crypto';
import {
    findDevicesByUserId,
    findDeviceById,
    createDevice,
    updateDevice,
    updateDeviceConsent,
    deleteDevice,
} from '@/lib/repositories/device.repository';
import { ForbiddenError, NotFoundError } from '@/lib/types/api.types';
import { CreateDeviceInput, UpdateDeviceInput } from '@/lib/validations/device.schema';
import { IDevice } from '@/lib/types/device.types';

function toIDevice(doc: {
    _id: unknown;
    userId: unknown;
    name: string;
    token: string;
    consentGranted: boolean;
    consentAt: Date | null;
    lastSeen: Date | null;
    isActive: boolean;
    platform: string;
    createdAt: Date;
    updatedAt: Date;
}): IDevice {
    return {
        _id: String(doc._id),
        userId: String(doc.userId),
        name: doc.name,
        token: doc.token,
        consentGranted: doc.consentGranted,
        consentAt: doc.consentAt,
        lastSeen: doc.lastSeen,
        isActive: doc.isActive,
        platform: doc.platform as IDevice['platform'],
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
    };
}

export async function getUserDevices(userId: string): Promise<IDevice[]> {
    const docs = await findDevicesByUserId(userId);
    return docs.map(toIDevice);
}

export async function getDeviceForUser(userId: string, deviceId: string): Promise<IDevice> {
    const device = await findDeviceById(deviceId);
    if (!device) throw new NotFoundError('Device');
    if (String(device.userId) !== userId) throw new ForbiddenError('Access denied to this device');
    return toIDevice(device);
}

export async function addDevice(userId: string, input: CreateDeviceInput): Promise<IDevice> {
    const token = crypto.randomUUID();
    const doc = await createDevice({ userId, name: input.name, platform: input.platform, token });
    return toIDevice(doc);
}

export async function editDevice(
    userId: string,
    deviceId: string,
    input: UpdateDeviceInput
): Promise<IDevice> {
    await getDeviceForUser(userId, deviceId); // ownership check
    const updated = await updateDevice(deviceId, input);
    if (!updated) throw new NotFoundError('Device');
    return toIDevice(updated);
}

export async function setDeviceConsent(
    userId: string,
    deviceId: string,
    granted: boolean
): Promise<IDevice> {
    await getDeviceForUser(userId, deviceId); // ownership check
    const updated = await updateDeviceConsent(deviceId, granted);
    if (!updated) throw new NotFoundError('Device');
    return toIDevice(updated);
}

export async function removeDevice(userId: string, deviceId: string): Promise<void> {
    await getDeviceForUser(userId, deviceId); // ownership check
    await deleteDevice(deviceId);
}
