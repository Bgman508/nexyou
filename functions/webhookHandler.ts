import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import { createHmac } from 'node:crypto';

Deno.serve(async (req) => {
    try {
        // Verify webhook signature first (before any processing)
        const signature = req.headers.get('x-nexyou-signature');
        const body = await req.text();
        
        if (!signature) {
            return Response.json({ error: 'Missing webhook signature' }, { status: 401 });
        }

        // Verify signature using webhook secret
        const webhookSecret = Deno.env.get('NEXYOU_WEBHOOK_SECRET');
        if (!webhookSecret) {
            console.error('NEXYOU_WEBHOOK_SECRET not configured');
            return Response.json({ error: 'Webhook not configured' }, { status: 500 });
        }

        const expectedSignature = createHmac('sha256', webhookSecret)
            .update(body)
            .digest('hex');

        if (`sha256=${expectedSignature}` !== signature) {
            return Response.json({ error: 'Invalid webhook signature' }, { status: 401 });
        }

        // Now parse the verified payload
        const payload = JSON.parse(body);
        const base44 = createClientFromRequest(req);
        
        const { handle_id, event_type, data } = payload;

        if (!handle_id || !event_type) {
            return Response.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Get all active integrations for this handle
        const integrations = await base44.asServiceRole.entities.Integration.filter({
            handle_id: { '$eq': handle_id },
            is_active: { '$eq': true }
        });

        const results = [];

        for (const integration of integrations) {
            // Check if this integration should be triggered for this event
            if (!integration.config.events?.includes(event_type)) {
                continue;
            }

            try {
                switch (integration.type) {
                    case 'webhook':
                        await triggerWebhook(integration, payload);
                        break;
                    case 'slack':
                        await triggerSlack(integration, payload);
                        break;
                    case 'discord':
                        await triggerDiscord(integration, payload);
                        break;
                    case 'mailchimp':
                        await triggerMailchimp(integration, payload);
                        break;
                }

                // Update trigger count
                await base44.asServiceRole.entities.Integration.update(integration.id, {
                    trigger_count: (integration.trigger_count || 0) + 1,
                    last_triggered: new Date().toISOString()
                });

                results.push({
                    integration: integration.name,
                    status: 'success'
                });

            } catch (error) {
                console.error(`Integration ${integration.name} failed:`, error);
                results.push({
                    integration: integration.name,
                    status: 'failed',
                    error: error.message
                });
            }
        }

        return Response.json({
            success: true,
            triggered_integrations: results
        });

    } catch (error) {
        console.error('Webhook handler error:', error);
        return Response.json({ error: 'Webhook processing failed' }, { status: 500 });
    }
});

async function triggerWebhook(integration, payload) {
    const response = await fetch(integration.config.webhook_url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Nexyou-Signature': 'webhook-signature' // In production, add proper signature
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error(`Webhook failed: ${response.statusText}`);
    }
}

async function triggerSlack(integration, payload) {
    const slackMessage = {
        text: `🔔 New ${payload.event_type} event`,
        attachments: [{
            color: '#00FF9C',
            fields: [
                {
                    title: 'Handle',
                    value: payload.data?.handle || 'Unknown',
                    short: true
                },
                {
                    title: 'Event',
                    value: payload.event_type,
                    short: true
                }
            ]
        }]
    };

    const response = await fetch(integration.config.webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(slackMessage)
    });

    if (!response.ok) {
        throw new Error(`Slack notification failed: ${response.statusText}`);
    }
}

async function triggerDiscord(integration, payload) {
    const discordMessage = {
        embeds: [{
            title: `New ${payload.event_type} event`,
            color: 65484, // Green color
            fields: [
                {
                    name: 'Handle',
                    value: payload.data?.handle || 'Unknown',
                    inline: true
                },
                {
                    name: 'Event Type',
                    value: payload.event_type,
                    inline: true
                }
            ],
            timestamp: new Date().toISOString()
        }]
    };

    const response = await fetch(integration.config.webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(discordMessage)
    });

    if (!response.ok) {
        throw new Error(`Discord notification failed: ${response.statusText}`);
    }
}

async function triggerMailchimp(integration, payload) {
    // Example: Add contact to Mailchimp list
    if (payload.event_type === 'lead_captured' && payload.data?.email) {
        const mailchimpData = {
            email_address: payload.data.email,
            status: 'subscribed',
            merge_fields: {
                FNAME: payload.data.name?.split(' ')[0] || '',
                LNAME: payload.data.name?.split(' ').slice(1).join(' ') || ''
            }
        };

        const response = await fetch(`https://us1.api.mailchimp.com/3.0/lists/${integration.config.list_id}/members`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${integration.config.api_key}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(mailchimpData)
        });

        if (!response.ok) {
            throw new Error(`Mailchimp sync failed: ${response.statusText}`);
        }
    }
}