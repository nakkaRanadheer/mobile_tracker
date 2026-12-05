import mongoose from 'mongoose';
import { DeviceModel, DeviceDocument } from '@/lib/models/Device';
import { LocationEventModel } from '@/lib/models/LocationEvent';
import { connectDB } from '@/lib/db/mongoose';
import { CreateDeviceInput, UpdateDeviceInput } from '@/lib/validations/device.schema';

export async function findDevicesByUserId(userId: string): Promise<DeviceDocument[]> {
    await connectDB();
    return DeviceModel.find({ userId }).sort({ createdAt: -1 });
}

export async function findDeviceById(deviceId: string): Promise<DeviceDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(deviceId)) return null;
    await connectDB();
    return DeviceModel.findById(deviceId);
}

export async function findDeviceByToken(token: string): Promise<DeviceDocument | null> {
    await connectDB();
    return DeviceModel.findOne({ token });
}

/**
 * Find the first active, consent-granted device belonging to a user.
 * Used for phone-number-based lookup.
 */
export async function findActiveConsentedDeviceByUserId(
    userId: string
): Promise<DeviceDocument | null> {
    await connectDB();
    return DeviceModel.findOne({ userId, isActive: true, consentGranted: true }).sort({
        lastSeen: -1,
    });
}

export async function createDevice(data: {
    userId: string;
    name: string;
    platform: CreateDeviceInput['platform'];
    token: string;
}): Promise<DeviceDocument> {
    await connectDB();
    const device = new DeviceModel(data);
    return device.save();
}

export async function updateDevice(
    deviceId: string,
    data: UpdateDeviceInput
): Promise<DeviceDocument | null> {
    await connectDB();
    return DeviceModel.findByIdAndUpdate(deviceId, { $set: data }, { new: true });
}

export async function updateDeviceConsent(
    deviceId: string,
    granted: boolean
): Promise<DeviceDocument | null> {
    await connectDB();
    return DeviceModel.findByIdAndUpdate(
        deviceId,
        { $set: { consentGranted: granted, consentAt: new Date() } },
        { new: true }
    );
}

export async function updateDeviceLastSeen(deviceId: string): Promise<void> {
    await connectDB();
    await DeviceModel.findByIdAndUpdate(deviceId, { $set: { lastSeen: new Date() } });
}

export async function deleteDevice(deviceId: string): Promise<void> {
    if (!mongoose.Types.ObjectId.isValid(deviceId)) return;
    await connectDB();
    await Promise.all([
        DeviceModel.findByIdAndDelete(deviceId),
        LocationEventModel.deleteMany({ deviceId }),
    ]);
}
