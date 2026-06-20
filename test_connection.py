import ee

# 1. Paste the "client_email" from your JSON file here
SERVICE_ACCOUNT = 'hotspot@hcho-hotspot-tracker.iam.gserviceaccount.com'

# 2. Point this to the JSON file in your folder
KEY_FILE = 'credentials.json'

# 3. Enter the Project ID you created in Google Cloud (e.g., 'bah-aqi-monitor')
PROJECT_ID = 'hcho-hotspot-tracker'

print("Attempting to connect to Google Earth Engine...")

try:
    # Generate the credentials object
    credentials = ee.ServiceAccountCredentials(SERVICE_ACCOUNT, KEY_FILE)
    
    # Initialize the Earth Engine API
    ee.Initialize(credentials, project=PROJECT_ID)
    
    print("Success! Earth Engine API is connected and ready to pull satellite data.")
    
except Exception as e:
    print(f"Connection failed: {e}")