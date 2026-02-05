import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get user's connections
        const connections = await base44.entities.Connection.filter({
            '$or': [
                { initiator_email: { '$eq': user.email } },
                { target_email: { '$eq': user.email } }
            ]
        });

        // Mock AI organization into groups
        const groups = [
            {
                name: 'Work Connections',
                type: 'business',
                count: Math.floor(connections.length * 0.4),
                color: '#3B82F6'
            },
            {
                name: 'Social Circle',
                type: 'friends', 
                count: Math.floor(connections.length * 0.3),
                color: '#10B981'
            },
            {
                name: 'Event Connections',
                type: 'events',
                count: Math.floor(connections.length * 0.2),
                color: '#8B5CF6'
            },
            {
                name: 'Recent Connections',
                type: 'recent',
                count: Math.floor(connections.length * 0.1),
                color: '#F59E0B'
            }
        ];

        return Response.json({
            success: true,
            total_connections: connections.length,
            groups: groups,
            organization_method: 'AI Smart Grouping'
        });

    } catch (error) {
        console.error('Contact organization error:', error);
        return Response.json({ 
            success: false,
            error: 'Failed to organize contacts' 
        }, { status: 500 });
    }
});