const CACHE_KEY_PREFIX = "voltes_geo_";
const REQUEST_DELAY = 400;
const MAX_RETRIES = 3;

let queue = [];
let isProcessing = false;

// Load from localStorage if available
function getCached(key) {
    try {
        const item = localStorage.getItem(CACHE_KEY_PREFIX + key);
        return item || null;
    } catch (e) {
        return null;
    }
}

function setCached(key, value) {
    try {
        localStorage.setItem(CACHE_KEY_PREFIX + key, value);
    } catch (e) {
        console.warn("LocalStorage full/error", e);
    }
}

async function processQueue() {
    if (isProcessing || queue.length === 0) return;
    isProcessing = true;

    const { lat, lon, resolve, retryCount } = queue.shift();
    const key = `${lat},${lon}`;

    // Check cache again just in case (race condition)
    const cached = getCached(key);
    if (cached) {
        resolve(cached);
        isProcessing = false;
        setTimeout(processQueue, 50);
        return;
    }

    if (!window.google || !window.google.maps) {
        // Maps not loaded, push back and wait
        console.log("Waiting for Maps API...");
        queue.unshift({ lat, lon, resolve, retryCount });
        isProcessing = false;
        setTimeout(processQueue, 1000);
        return;
    }

    const geocoder = new window.google.maps.Geocoder();

    try {
        console.log(`Geocoding request for ${lat},${lon}...`);
        const { results } = await geocoder.geocode({ location: { lat, lng: lon } });
        if (results && results[0]) {
            const fullAddr = results[0].formatted_address;
            const shortAddr = fullAddr.split(',').slice(0, 2).join(', ');
            setCached(key, shortAddr);
            resolve(shortAddr);
        } else {
            console.warn("No results for", lat, lon);
            resolve(null);
        }
    } catch (err) {
        console.warn(`Geocoding failed for ${lat},${lon}:`, err);
        if (err.code === 'OVER_QUERY_LIMIT' && retryCount < MAX_RETRIES) {
            console.log(`Over limit. Retrying ${lat},${lon} (Attempt ${retryCount + 1})...`);
            // Push back to FRONT of queue for retry
            queue.unshift({ lat, lon, resolve, retryCount: retryCount + 1 });
            isProcessing = false;
            // Exponential backoff + jitter
            const backoff = (retryCount + 1) * 1000 + Math.random() * 500;
            setTimeout(processQueue, backoff);
            return;
        }
        resolve(null);
    }

    setTimeout(() => {
        isProcessing = false;
        processQueue();
    }, REQUEST_DELAY);
}

export function getGeocodedAddress(lat, lon) {
    return new Promise((resolve) => {
        const key = `${lat},${lon}`;

        // 1. Check Memory/Local Cache
        const cached = getCached(key);
        if (cached) {
            resolve(cached);
            return;
        }

        // 2. Queue Request
        queue.push({ lat, lon, resolve, retryCount: 0 });
        processQueue();
    });
}

// Optimization: Move this request to the front of the queue if it's still pending
export function prioritizeAddress(lat, lon) {
    const index = queue.findIndex(item => item.lat === lat && item.lon === lon);
    if (index > 0) {
        // Move to front
        const item = queue.splice(index, 1)[0];
        queue.unshift(item);
    }
}

// Cleanup: Remove request from queue if component unmounts
export function cancelGeocode(lat, lon) {
    const index = queue.findIndex(item => item.lat === lat && item.lon === lon);
    if (index >= 0) {
        queue.splice(index, 1);
        // console.log(`Cancelled ${lat},${lon}`);
    }
}
