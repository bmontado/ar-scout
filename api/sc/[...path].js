export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');

    if (req.method === 'OPTIONS') {
        return res.status(204).end();
    }

    // Handle path - can be array (catch-all) or string (rewrite)
    let scPath = req.query.path;
    if (!scPath) {
        return res.status(400).json({ error: 'Missing path' });
    }

    // Normalize: if array join it, if string use as-is
    const pathStr = Array.isArray(scPath) ? scPath.join('/') : scPath;
    const fullPath = '/api/v2/' + pathStr;

    // Forward query params (exclude 'path')
    const url = new URL(fullPath, 'https://customer.api.soundcharts.com');
    Object.entries(req.query).forEach(([key, value]) => {
        if (key !== 'path') {
            url.searchParams.set(key, value);
        }
    });

    try {
        const response = await fetch(url.toString(), {
            method: 'GET',
            headers: {
                'x-app-id': process.env.SC_APP_ID || 'BMONTADO-API_6D605D22',
                'x-api-key': process.env.SC_API_KEY || 'c2256833545b84f7',
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        const quota = response.headers.get('x-quota-remaining');
        if (quota) {
            res.setHeader('x-quota-remaining', quota);
        }

        return res.status(response.status).json(data);
    } catch (error) {
        return res.status(502).json({ error: 'Proxy failed', message: error.message });
    }
}
