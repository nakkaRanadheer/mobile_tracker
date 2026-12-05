/**
 * Phone-number-based tracking service.
 *
 * Flow:
 *  1. Caller (logged-in user) supplies a target phone number.
 *  2. We look up the user who owns that number (must be phoneVerified=true).
 *  3. We find their most-recently-seen active device that has consentGranted=true.
 *  4. We return the latest location for that device.
 *
 * Privacy contract:
 *  - Only verified phone numbers are discoverable.
 *  - Only devices with explicit consent are exposed.
 *  - The device owner's userId, token, and email are never returned.
 */

import { findUserByPhone } from '@/lib/repositories/user.repository';
import { findActiveConsentedDeviceByUserId } from '@/lib/repositories/device.repository';
import { getLatestLocationForDevice, getLocationHistory } from '@/lib/repositories/location.repository';
import { BadRequestError, ForbiddenError, NotFoundError } from '@/lib/types/api.types';
import { ILocationEvent } from '@/lib/types/device.types';
import { isValidE164, isValidIndianNumber, normalisePhone } from '@/lib/utils/phone';

export interface PhoneTrackResult {
    ownerName: string;
    deviceName: string;
    platform: string;
    lastSeen: Date | null;
    location: ILocationEvent | null;
    history: ILocationEvent[];
}

function mapEvent(rawEvent: {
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
        _id: String(rawEvent._id),
        deviceId: String(rawEvent.deviceId),
        userId: String(rawEvent.userId),
        latitude: rawEvent.latitude,
        longitude: rawEvent.longitude,
        accuracy: rawEvent.accuracy,
        altitude: rawEvent.altitude,
        speed: rawEvent.speed,
        heading: rawEvent.heading,
        timestamp: rawEvent.timestamp,
        createdAt: rawEvent.createdAt,
    };
}

export async function trackByPhone(phone: string): Promise<PhoneTrackResult> {
    const normalised = normalisePhone(phone);
    if (!isValidIndianNumber(normalised) && !isValidE164(normalised)) {
        throw new BadRequestError('Invalid phone number format');
    }

    // 1. Resolve phone → user
    const owner = await findUserByPhone(normalised);
    if (!owner) {
        throw new NotFoundError('Verified account for this phone number');
    }

    // 2. Find their active consented device
    const device = await findActiveConsentedDeviceByUserId(String(owner._id));
    if (!device) {
        throw new ForbiddenError(
            'The account holder has not granted location sharing consent on any active device.'
        );
    }

    // 3. Latest location + recent trail
    const [rawEvent, rawHistory] = await Promise.all([
        getLatestLocationForDevice(String(device._id)),
        getLocationHistory({ deviceId: String(device._id), limit: 25 }),
    ]);

    const location = rawEvent ? mapEvent(rawEvent) : null;
    const history = rawHistory.map(mapEvent);

    return {
        ownerName: owner.name,
        deviceName: device.name,
        platform: device.platform,
        lastSeen: device.lastSeen,
        location,
        history,
    };
}
