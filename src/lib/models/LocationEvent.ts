import mongoose, { Schema, Model, Document, Types } from 'mongoose';

export interface LocationEventDocument extends Document {
    deviceId: Types.ObjectId;
    userId: Types.ObjectId;
    latitude: number;
    longitude: number;
    accuracy: number | null;
    altitude: number | null;
    speed: number | null;
    heading: number | null;
    timestamp: Date;
    createdAt: Date;
}

const locationEventSchema = new Schema<LocationEventDocument>(
    {
        deviceId: { type: Schema.Types.ObjectId, ref: 'Device', required: true },
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
        accuracy: { type: Number, default: null },
        altitude: { type: Number, default: null },
        speed: { type: Number, default: null },
        heading: { type: Number, default: null },
        timestamp: { type: Date, required: true },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
    }
);

// Compound index for fast device history queries
locationEventSchema.index({ deviceId: 1, timestamp: -1 });
locationEventSchema.index({ userId: 1, timestamp: -1 });
// TTL: auto-delete location events older than 90 days
locationEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export const LocationEventModel: Model<LocationEventDocument> =
    mongoose.models.LocationEvent ??
    mongoose.model<LocationEventDocument>('LocationEvent', locationEventSchema);
