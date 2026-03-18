// Vercel Serverless Function — Soundcharts API Proxy
// Route: /api/sc/*  →  https://customer.api.soundcharts.com/api/v2/*

export default async function handler(req, res) {
    // CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');

    if (req.method === 'OPTIONS') {
        return res.status(204).end();
    }

    // Extract the path after /api/sc/
    const scPath = req.query.path;
    if (!scPath || scPath.length === 0) {
        return res.status(400).json({ error: 'Missing path' });
    }

    const fullPath = '/api/v2/' + scPath.join('/');

    // Forward query params (except 'path' which is the catch-all)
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

        // Forward quota header
        const quota = response.headers.get('x-quota-remaining');
        if (quota) {
            res.setHeader('x-quota-remaining', quota);
        }

        return res.status(response.status).json(data);
    } catch (error) {
        console.error('Proxy error:', error);
        return res.status(502).json({ error: 'Proxy failed', message: error.message });
    }
}
