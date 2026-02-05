import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        // Auth check is good practice, even for internal-facing functions
        const base44 = createClientFromRequest(req);
        await base44.auth.me();

        const { latitude, longitude } = await req.json();

        if (latitude === undefined || longitude === undefined) {
            return new Response(JSON.stringify({ error: 'Latitude and longitude are required.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }

        // This is a mock. In a real app, you'd query your 'AutomationRule' entity.
        const triggeredRules = [];
        
        return new Response(JSON.stringify({ success: true, triggered_rules: triggeredRules }), { status: 200, headers: { 'Content-Type': 'application/json' } });

    } catch (error) {
        // If auth fails or another error occurs
        const isAuthError = error.message.includes("Unauthorized");
        return new Response(JSON.stringify({ error: error.message }), { status: isAuthError ? 401 : 500, headers: { 'Content-Type': 'application/json' } });
    }
});