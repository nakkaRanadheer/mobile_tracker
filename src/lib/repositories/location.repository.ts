import { LocationEventModel, LocationEventDocument } from '@/lib/models/LocationEvent';
import { connectDB } from '@/lib/db/mongoose';
import { PushLocationInput } from '@/lib/validations/device.schema';

export async function createLocationEvent(data: {
    deviceId: string;
    userId: string;
    input: PushLocationInput;
}): Promise<LocationEventDocument> {
    await connectDB();
    const event = new LocationEventModel({
        deviceId: data.deviceId,
        userId: data.userId,
        latitude: data.input.latitude,
        longitude: data.input.longitude,
        accuracy: data.input.accuracy ?? null,
        altitude: data.input.altitude ?? null,
        speed: data.input.speed ?? null,
        heading: data.input.heading ?? null,
        timestamp: new Date(data.input.timestamp),
    });
    return event.save();
}

export async function getLatestLocationForDevice(
    deviceId: string
): Promise<LocationEventDocument | null> {
    await connectDB();
    return LocationEventModel.findOne({ deviceId }).sort({ timestamp: -1 });
}

export async function getLocationHistory(params: {
    deviceId: string;
    from?: Date;
    to?: Date;
    limit?: number;
}): Promise<LocationEventDocument[]> {
    await connectDB();

    const query: Record<string, unknown> = { deviceId: params.deviceId };

    if (params.from || params.to) {
        query.timestamp = {};
        if (params.from) (query.timestamp as Record<string, Date>).$gte = params.from;
        if (params.to) (query.timestamp as Record<string, Date>).$lte = params.to;
    }

    return LocationEventModel.find(query)
        .sort({ timestamp: -1 })
        .limit(params.limit ?? 100);
}
