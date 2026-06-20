require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Hotspot = require('./models/Hotspot'); // Import the Hotspot model

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

// Basic Health Check Route
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'success', message: 'AQI API is running smoothly.' });
});

// GET Route to fetch all satellite hotspots for the frontend map
app.get('/api/hotspots', async (req, res) => {
  try {
    const hotspots = await Hotspot.find({});
    res.status(200).json({
      success: true,
      count: hotspots.length,
      data: hotspots
    });
  } catch (error) {
    console.error('Error fetching hotspots:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving data points.'
    });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});