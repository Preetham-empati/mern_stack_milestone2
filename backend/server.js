import dns from 'dns';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import documentRoutes from './routes/documentRoutes.js';

// Resolve Node.js DNS resolution issues on Windows for Atlas SRV connection strings
dns.setDefaultResultOrder('ipv4first');

// Load environment variables from .env file
dotenv.config();

// Establish connection to MongoDB
connectDB();

const app = express();

// Middleware
app.use(cors()); // Enable Cross-Origin Resource Sharing
app.use(express.json()); // Allow parsing of JSON request bodies

// Mount API routes
app.use('/api/documents', documentRoutes);

// Base route for API check
app.get('/', (req, res) => {
  res.send('ZenDocs MERN REST API is running successfully.');
});

// Port configuration
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running in development mode on port ${PORT}`);
});
