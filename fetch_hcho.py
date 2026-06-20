import ee
import webbrowser

# --- 1. AUTHENTICATION DETAILS ---
SERVICE_ACCOUNT = 'hotspot@hcho-hotspot-tracker.iam.gserviceaccount.com'
KEY_FILE = 'credentials.json'
PROJECT_ID = 'hcho-hotspot-tracker'

print("Authenticating with Google Earth Engine...")
try:
    credentials = ee.ServiceAccountCredentials(SERVICE_ACCOUNT, KEY_FILE)
    ee.Initialize(credentials, project=PROJECT_ID)
    print("Authentication Successful! Fetching satellite data...\n")
except Exception as e:
    print(f"Connection failed: {e}")
    exit()

# --- 2. DEFINE THE AREA OF INTEREST (INDIA) ---
# We use the official UN FAO boundaries for India
india = ee.FeatureCollection("FAO/GAUL/2015/level0").filter(ee.Filter.eq('ADM0_NAME', 'India')).geometry()

# --- 3. QUERY THE SENTINEL-5P TROPOMI SATELLITE ---
# We are looking specifically at the Formaldehyde (HCHO) dataset
collection = (ee.ImageCollection('COPERNICUS/S5P/NRTI/L3_HCHO')
              .select('tropospheric_HCHO_column_number_density')
              .filterBounds(india)
              # Let's look at a week of data to filter out daily cloud cover
              .filterDate('2024-05-01', '2024-05-07'))

# Calculate the average HCHO over that week and clip it strictly to India's borders
hcho_image = collection.mean().clip(india)

# --- 4. GENERATE A VISUAL HEATMAP ---
# We define visual parameters to color-code the pollution levels
# Low HCHO = Black/Blue | High HCHO (Hotspots) = Red/Orange/Yellow
vis_params = {
    'min': 0.0,
    'max': 0.0003, # This max value highlights hotspots well
    'palette': ['black', 'blue', 'purple', 'cyan', 'green', 'yellow', 'red'],
    'region': india,
    'dimensions': 800, # Image resolution
    'format': 'png'
}

# Ask Google Earth Engine to generate a URL for this processed image
try:
    thumbnail_url = hcho_image.getThumbURL(vis_params)
    print("==================================================")
    print("🛰️ DATA FETCH SUCCESSFUL!")
    print("Click the link below to view the HCHO Hotspot Map of India:")
    print(thumbnail_url)
    print("==================================================")
    
    # Optional: Automatically open the link in your default web browser
    webbrowser.open(thumbnail_url)
    
except Exception as e:
    print(f"Failed to generate map: {e}")