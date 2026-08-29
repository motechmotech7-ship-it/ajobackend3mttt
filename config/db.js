import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI, {
            // Fail fast instead of hanging the Render deploy if Atlas is unreachable
            // (most commonly an IP allow-list issue).
            serverSelectionTimeoutMS: 10000,
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`MongoDB connection error: ${error.message}`);
        console.error('Check MONGO_URI and that your MongoDB Atlas Network Access allows 0.0.0.0/0 (required for Render).');
        process.exit(1);
    }
};

// Surface connection drops instead of failing silently mid-request.
mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected - mongoose will attempt to reconnect.');
});

mongoose.connection.on('error', (error) => {
    console.error(`MongoDB runtime error: ${error.message}`);
});

export default connectDB;
