import ee
import json
import os

# --- 1. AUTHENTICATION ---
SERVICE_ACCOUNT = 'hotspot@hcho-hotspot-tracker.iam.gserviceaccount.com'
KEY_FILE = 'credentials.json'
PROJECT_ID = 'hcho-hotspot-tracker'

print("Authenticating with Google Earth Engine...")
try:
    credentials = ee.ServiceAccountCredentials(SERVICE_ACCOUNT, KEY_FILE)
    ee.Initialize(credentials, project=PROJECT_ID)
    print("Authentication Successful! Processing data...\n")
except Exception as e:
    print(f"Connection failed: {e}")
    exit()

# --- 2. DEFINE AREA & DATE ---
india = ee.FeatureCollection("FAO/GAUL/2015/level0").filter(ee.Filter.eq('ADM0_NAME', 'India')).geometry()
TARGET_DATE = '2024-05-01'
END_DATE = '2024-05-07'
# HOTSPOT_THRESHOLD = 0.0002  # Higher threshold isolates the most severe burnings
HOTSPOT_THRESHOLD = 0.0004

# --- 3. FETCH AND FILTER THE DATA ---
print(f"Querying Sentinel-5P TROPOMI data for India from {TARGET_DATE} to {END_DATE}...")
collection = (ee.ImageCollection('COPERNICUS/S5P/OFFL/L3_HCHO')
              .select('tropospheric_HCHO_column_number_density')
              .filterBounds(india)
              .filterDate(TARGET_DATE, END_DATE))

hcho_image = collection.mean().clip(india)

# --- 4. ISOLATE THE HOTSPOTS ---
hotspot_mask = hcho_image.gt(HOTSPOT_THRESHOLD)
hotspots_only = hcho_image.updateMask(hotspot_mask)

# --- 5. EXTRACT COORDINATES WITH SAFE GUARDRAILS ---
print("Extracting latitude/longitude coordinates of severe hotspots...")
# We use a 10km scale and append .limit(3000) to keep the payload safe for getInfo()
hotspot_features = hotspots_only.sample(
    region=india,
    scale=10000,     # Increased to 10km to lower pixel density
    geometries=True
).limit(3000)        # Crucial Fix: Caps the collection size so it never crashes

# --- 6. EXPORT TO JSON ---
try:
    raw_data = hotspot_features.getInfo()
    
    output_data = []
    for feature in raw_data['features']:
        coords = feature['geometry']['coordinates']
        value = feature['properties']['tropospheric_HCHO_column_number_density']
        output_data.append({
            "longitude": coords[0],
            "latitude": coords[1],
            "hcho_value": value
        })
        
    print(f"\nSUCCESS: Safely extracted {len(output_data)} severe HCHO hotspot locations.")
    
    output_filename = "hotspots_data.json"
    with open(output_filename, 'w') as f:
        json.dump(output_data, f, indent=4)
        
    print(f"Data saved cleanly to -> {os.path.abspath(output_filename)}\n")

except Exception as e:
    print(f"Failed to extract data: {e}")