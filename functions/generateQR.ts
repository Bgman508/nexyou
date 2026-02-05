
import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

// Comprehensive input validation
const validateInput = (data) => {
    const errors = [];
    
    if (!data || typeof data !== 'object') {
        errors.push('Invalid request body');
        return errors;
    }
    
    if (!data.handle || typeof data.handle !== 'string') {
        errors.push('Handle is required and must be a string');
    } else {
        // Allow letters, numbers, underscores, periods, hyphens, and spaces
        if (!/^[a-zA-Z0-9_.\-\s]{1,50}$/.test(data.handle)) {
            errors.push('Handle must be 1-50 characters, containing letters, numbers, underscores, periods, hyphens, and spaces');
        }
    }
    
    return errors;
};

// Rate limiting
const rateLimiter = new Map();
const RATE_LIMIT = 30; // 30 requests per minute
const WINDOW_SIZE = 60 * 1000; // 1 minute

const checkRateLimit = (ip) => {
    const now = Date.now();
    const key = `qr-${ip}`;
    
    if (!rateLimiter.has(key)) {
        rateLimiter.set(key, { count: 1, resetTime: now + WINDOW_SIZE });
        return true;
    }
    
    const bucket = rateLimiter.get(key);
    
    if (now > bucket.resetTime) {
        rateLimiter.set(key, { count: 1, resetTime: now + WINDOW_SIZE });
        return true;
    }
    
    if (bucket.count >= RATE_LIMIT) {
        return false;
    }
    
    bucket.count++;
    return true;
};

Deno.serve(async (req) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers });
    }

    try {
        // Rate limiting
        const clientIP = req.headers.get('x-forwarded-for')?.split(',')[0] || 
                        req.headers.get('x-real-ip') || 
                        req.headers.get('cf-connecting-ip') ||
                        'unknown';
        
        if (!checkRateLimit(clientIP)) {
            return Response.json(
                { 
                    error: 'Rate limit exceeded. Please wait before generating another QR code.',
                    retryAfter: 60 
                }, 
                { status: 429, headers }
            );
        }

        // Parse request data
        let requestData;
        try {
            requestData = await req.json();
        } catch (error) {
            return Response.json(
                { error: 'Invalid JSON in request body' },
                { status: 400, headers }
            );
        }

        // Validate input
        const validationErrors = validateInput(requestData);
        if (validationErrors.length > 0) {
            return Response.json(
                { 
                    error: 'Validation failed', 
                    details: validationErrors,
                    receivedHandle: requestData.handle 
                },
                { status: 400, headers }
            );
        }

        const { handle } = requestData;
        
        // FIX: Point the QR code to the PublicProfile page, not the root.
        const profileUrl = `https://nexyou.app/PublicProfile?handle=${encodeURIComponent(handle)}`;
        
        // QR Code generation with multiple fallback services
        const qrServices = [
            {
                name: 'QR Server',
                url: `https://api.qrserver.com/v1/create-qr-code/`,
                params: {
                    size: '400x400',
                    data: profileUrl,
                    format: 'png',
                    margin: '20',
                    qzone: '2',
                    color: '000000',
                    bgcolor: 'ffffff'
                }
            },
            {
                name: 'Google Charts',
                url: `https://chart.googleapis.com/chart`,
                params: {
                    chs: '400x400',
                    cht: 'qr',
                    chl: profileUrl,
                    chld: 'L|2',
                    choe: 'UTF-8'
                }
            }
        ];

        let qrResponse;
        let serviceUsed;
        let lastError;

        // Try each QR service
        for (const service of qrServices) {
            try {
                const url = new URL(service.url);
                Object.entries(service.params).forEach(([key, value]) => {
                    url.searchParams.append(key, value);
                });

                console.log(`Attempting QR generation with ${service.name}: ${url.toString()}`);
                
                qrResponse = await fetch(url.toString(), {
                    method: 'GET',
                    headers: {
                        'User-Agent': 'Nexyou-QR-Generator/2.0',
                        'Accept': 'image/png, image/*, */*'
                    }
                });

                if (qrResponse.ok) {
                    serviceUsed = service.name;
                    console.log(`QR generation successful with ${service.name}`);
                    break;
                } else {
                    lastError = `${service.name} returned ${qrResponse.status}: ${qrResponse.statusText}`;
                    console.warn(lastError);
                }
            } catch (error) {
                lastError = `${service.name} failed: ${error.message}`;
                console.error(lastError);
                continue;
            }
        }

        if (!qrResponse || !qrResponse.ok) {
            console.error('All QR services failed:', lastError);
            return Response.json(
                { 
                    error: 'QR code generation failed. All services are temporarily unavailable.',
                    details: lastError,
                    fallbackUrl: profileUrl
                },
                { status: 503, headers }
            );
        }
        
        // Convert image to base64
        const imageBuffer = await qrResponse.arrayBuffer();
        const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));
        const dataUrl = `data:image/png;base64,${base64Image}`;
        
        // Verify the generated QR code is valid (basic size check)
        if (imageBuffer.byteLength < 500) {
            throw new Error('Generated QR code appears to be invalid (too small)');
        }
        
        const response = {
            success: true,
            qrCode: dataUrl,
            profileUrl: profileUrl,
            handle: handle,
            metadata: {
                format: 'png',
                size: '400x400',
                serviceUsed: serviceUsed,
                generatedAt: new Date().toISOString(),
                sizeBytes: imageBuffer.byteLength
            }
        };

        console.log(`QR code generated successfully for handle: ${handle} using ${serviceUsed}`);
        
        return Response.json(response, { headers });

    } catch (error) {
        console.error('Critical QR generation error:', error);
        
        return Response.json({
            error: 'An unexpected error occurred during QR code generation',
            message: error.message,
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
        }, { status: 500, headers });
    }
});
