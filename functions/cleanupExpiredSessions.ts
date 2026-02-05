import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const now = new Date().toISOString();

        // Use service role for cleanup operations
        const serviceBase44 = base44.asServiceRole;

        // Clean up expired drop sessions
        const expiredDropSessions = await serviceBase44.entities.DropSession.filter({
            '$or': [
                { expires_at: { '$lt': now } },
                { is_active: { '$eq': false } }
            ]
        });

        let cleanedDropSessions = 0;
        for (const session of expiredDropSessions) {
            await serviceBase44.entities.DropSession.update(session.id, { is_active: false });
            cleanedDropSessions++;
        }

        // Clean up expired ephemeral connections
        const expiredEphemeralConnections = await serviceBase44.entities.EphemeralConnection.filter({
            expires_at: { '$lt': now },
            status: { '$ne': 'expired' }
        });

        let cleanedEphemeralConnections = 0;
        for (const connection of expiredEphemeralConnections) {
            await serviceBase44.entities.EphemeralConnection.update(connection.id, { status: 'expired' });
            cleanedEphemeralConnections++;
        }

        // Clean up expired moments
        const expiredMoments = await serviceBase44.entities.Moment.filter({
            expires_at: { '$lt': now },
            is_active: { '$eq': true }
        });

        let cleanedMoments = 0;
        for (const moment of expiredMoments) {
            await serviceBase44.entities.Moment.update(moment.id, { is_active: false });
            cleanedMoments++;
        }

        // Clean up expired connection stories
        const expiredStories = await serviceBase44.entities.ConnectionStory.filter({
            expires_at: { '$lt': now },
            is_active: { '$eq': true }
        });

        let cleanedStories = 0;
        for (const story of expiredStories) {
            await serviceBase44.entities.ConnectionStory.update(story.id, { is_active: false });
            cleanedStories++;
        }

        // Clean up expired group drops
        const expiredGroupDrops = await serviceBase44.entities.GroupDrop.filter({
            expires_at: { '$lt': now },
            is_active: { '$eq': true }
        });

        let cleanedGroupDrops = 0;
        for (const groupDrop of expiredGroupDrops) {
            await serviceBase44.entities.GroupDrop.update(groupDrop.id, { is_active: false });
            cleanedGroupDrops++;
        }

        const result = {
            cleaned_at: now,
            drop_sessions_cleaned: cleanedDropSessions,
            ephemeral_connections_cleaned: cleanedEphemeralConnections,
            moments_cleaned: cleanedMoments,
            stories_cleaned: cleanedStories,
            group_drops_cleaned: cleanedGroupDrops,
            total_cleaned: cleanedDropSessions + cleanedEphemeralConnections + cleanedMoments + cleanedStories + cleanedGroupDrops
        };

        console.log('Cleanup completed:', result);

        return Response.json(result);

    } catch (error) {
        console.error('Cleanup error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});