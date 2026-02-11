# My Weather & Time

Simple single-page web app that shows:

- Current **local time** for a location
- Current **temperature and conditions**
- **7-day forecast**

The app is **location-aware**:

- Use your **browser's geolocation** (`Use My Location` button), or
- Manually type a **city name** and search.

The UI uses a **blue + green** themed gradient and glassmorphism-style cards.

## How it works

- Built as a static HTML/CSS/JS app (no build step required).
- Uses the **OpenWeatherMap** APIs:
  - **One Call API** for current weather + daily forecast
  - **Geocoding API** (direct + reverse) to resolve latitude/longitude and place names
- Computes the **local time** using the timezone offset returned from OpenWeatherMap.

## Setup

1. Sign up at [OpenWeatherMap](https://openweathermap.org/api) and create an API key.
2. Open `app.js` and set:

   ```js
   const OPENWEATHER_API_KEY = "YOUR_REAL_API_KEY_HERE";
   ```

3. Open `index.html` in your browser, or serve the folder with any static HTTP server.

## Running locally

You can simply open `index.html` in your browser (double-click it), or use a small static server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000` in your browser.

