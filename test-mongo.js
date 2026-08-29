import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function testConnection() {
    console.log('\nTesting MongoDB connection...');

    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 5000
        });

        console.log('✅ MongoDB connected successfully!');
        console.log('Database:', mongoose.connection.name);

        await mongoose.disconnect();
    } catch (err) {
        console.error('❌ MongoDB connection failed:', err.message);
    }
}

testConnection();