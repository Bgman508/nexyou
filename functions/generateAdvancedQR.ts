import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { 
            handle, 
            design = {},
            size = 400,
            format = 'png' 
        } = await req.json();

        if (!handle) {
            return Response.json({ error: 'Handle is required' }, { status: 400 });
        }

        // Validate design parameters
        const foregroundColor = (design.colors?.foreground || '#000000').replace('#', '');
        const backgroundColor = (design.colors?.background || '#FFFFFF').replace('#', '');
        
        // Validate hex colors
        const isValidHex = (color) => /^[0-9A-Fa-f]{6}$/.test(color);
        if (!isValidHex(foregroundColor) || !isValidHex(backgroundColor)) {
            return Response.json({ error: 'Invalid color format. Use hex colors.' }, { status: 400 });
        }

        const profileUrl = `https://nexyou.app/?handle=${encodeURIComponent(handle)}`;

        // Build QR code URL with advanced styling
        const qrServiceUrl = new URL('https://api.qrserver.com/v1/create-qr-code/');
        qrServiceUrl.searchParams.append('size', `${size}x${size}`);
        qrServiceUrl.searchParams.append('data', profileUrl);
        qrServiceUrl.searchParams.append('format', format);
        qrServiceUrl.searchParams.append('color', foregroundColor);
        qrServiceUrl.searchParams.append('bgcolor', backgroundColor);
        qrServiceUrl.searchParams.append('margin', '15');
        qrServiceUrl.searchParams.append('qzone', '2');
        
        console.log(`Generating advanced QR with URL: ${qrServiceUrl.toString()}`);
        
        // Fetch the QR code
        const qrResponse = await fetch(qrServiceUrl.toString(), {
            headers: {
                'User-Agent': 'Nexyou-Advanced-QR/1.0'
            }
        });
        
        if (!qrResponse.ok) {
            throw new Error(`QR service returned ${qrResponse.status}: ${qrResponse.statusText}`);
        }

        if (format === 'svg') {
            const qrSvg = await qrResponse.text();
            return Response.json({ 
                qrCode: qrSvg, 
                format: 'svg',
                profileUrl: profileUrl 
            });
        } else {
            const imageBuffer = await qrResponse.arrayBuffer();
            const qrBase64 = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));
            return Response.json({ 
                qrCode: `data:image/${format};base64,${qrBase64}`,
                format: format,
                profileUrl: profileUrl,
                metadata: {
                    size: `${size}x${size}`,
                    colors: {
                        foreground: `#${foregroundColor}`,
                        background: `#${backgroundColor}`
                    },
                    generatedAt: new Date().toISOString()
                }
            });
        }

    } catch (error) {
        console.error('Advanced QR generation error:', error);
        return Response.json({ 
            error: 'Failed to generate advanced QR code',
            details: error.message 
        }, { status: 500 });
    }
});