require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Hotspot = require('./models/Hotspot');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('✅ Connected to MongoDB Atlas for database seeding...');

    // Resolve the path to hotspots_data.json in the parent directory
    const dataPath = path.join(__dirname, '../hotspots_data.json');

    if (!fs.existsSync(dataPath)) {
      console.error(`❌ Error: Cannot find hotspots_data.json at ${dataPath}`);
      process.exit(1);
    }

    // Read and parse JSON file
    const rawData = fs.readFileSync(dataPath, 'utf-8');
    const hotspots = JSON.parse(rawData);

    // Safety Step: Clear out previous entries to avoid duplicate stacking
    console.log('🧹 Flushing existing database collection...');
    await Hotspot.deleteMany({});

    // Bulk insert the 3,000 items
    console.log(`🚀 Uploading ${hotspots.length} satellite data points to Atlas...`);
    await Hotspot.insertMany(hotspots);

    console.log('🎉 SUCCESS: All data points migrated smoothly!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Seeding process failed:', err);
    process.exit(1);
  });