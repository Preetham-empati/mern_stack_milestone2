import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const connString = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/zendocs';
    console.log(`Connecting to MongoDB at: ${connString}`);
    
    const conn = await mongoose.connect(connString);
    console.log(`MongoDB Connected successfully: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    console.log('Express server will remain running. Mongoose will try to reconnect when MongoDB starts.');
  }
};

export default connectDB;
