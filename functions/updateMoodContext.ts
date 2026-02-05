import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { context_description } = await req.json();
        if (!context_description) {
            return Response.json({ error: 'context_description is required' }, { status: 400 });
        }

        const profiles = await base44.entities.AIProfile.filter({ user_email: { '$eq': user.email } });
        if (profiles.length === 0) {
            return Response.json({ error: 'AI Profile not found' }, { status: 404 });
        }
        const profile = profiles[0];

        const prompt = `
            A user's current mood is '${profile.current_mood}'. They have just entered a new context: "${context_description}".
            Based on this new context, analyze and determine their most likely new mood from this list: 
            [energetic, focused, social, creative, chill, professional, adventurous, contemplative].
            Also, extract up to 3 relevant interests from the context.
        `;

        const analysis = await base44.integrations.InvokeLLM({
            prompt: prompt,
            response_json_schema: {
                type: 'object',
                properties: {
                    new_mood: { type: 'string' },
                    new_interests: { type: 'array', items: { type: 'string' } }
                },
                required: ['new_mood']
            }
        });

        if (analysis) {
            const updatedProfile = await base44.entities.AIProfile.update(profile.id, {
                current_mood: analysis.new_mood,
                interests: [...new Set([...(profile.interests || []), ...(analysis.new_interests || [])])],
                context_data: {
                    ...profile.context_data,
                    recent_activities: [...(profile.context_data?.recent_activities || []), context_description].slice(-5)
                }
            });
            return Response.json(updatedProfile);
        }

        return Response.json({ error: 'Failed to analyze context' }, { status: 500 });

    } catch (error) {
        console.error('Mood context update error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});