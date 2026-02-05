import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { user_email } = await req.json();
        if (!user_email) {
            return Response.json({ error: 'user_email is required' }, { status: 400 });
        }
        
        // Fetch user's profile and recent connections
        const [aiProfiles, connections] = await Promise.all([
            base44.asServiceRole.entities.AIProfile.filter({ user_email: { '$eq': user_email } }),
            base44.asServiceRole.entities.Connection.filter({ 
                '$or': [
                    { initiator_email: { '$eq': user_email } },
                    { target_email: { '$eq': user_email } }
                ]
            }, '-created_date', 20)
        ]);

        if (aiProfiles.length === 0) {
            return Response.json({ error: 'AI Profile not found for user' }, { status: 404 });
        }
        const userProfile = aiProfiles[0];

        // Fetch potential candidates for recommendation (simplified for now)
        const candidates = await base44.asServiceRole.entities.Handle.filter({ 
            is_public: { '$eq': true },
            owner_email: { '$ne': user_email }
        }, null, 50);

        // Advanced prompt for the LLM
        const prompt = `
            Analyze the following user and find the best potential connections from the candidate list.
            
            User Profile:
            - Email: ${userProfile.user_email}
            - Interests: ${userProfile.interests?.join(', ') || 'N/A'}
            - Personality: Extroversion ${userProfile.personality_traits?.extroversion}, Openness ${userProfile.personality_traits?.openness}
            - Recent Connections: ${connections.map(c => `@${c.target_handle}`).join(', ')}

            Candidate List:
            ${candidates.map(c => `- @${c.handle} (Owner: ${c.owner_email}, Bio: ${c.bio || 'N/A'})`).join('\n')}

            Generate 3-5 high-quality connection recommendations. For each recommendation, provide a match score (0-1), reasons, and icebreakers.
            Focus on shared interests, complementary skills, and potential for valuable interaction.
        `;

        const recommendations = await base44.asServiceRole.integrations.InvokeLLM({
            prompt: prompt,
            response_json_schema: {
                type: 'object',
                properties: {
                    recommendations: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                recommended_handle: { type: 'string' },
                                recommended_user_email: { type: 'string' },
                                match_score: { type: 'number' },
                                match_reasons: { type: 'array', items: { type: 'string' } },
                                icebreaker_suggestions: { type: 'array', items: { type: 'string' } }
                            },
                            required: ['recommended_handle', 'recommended_user_email', 'match_score', 'match_reasons']
                        }
                    }
                }
            }
        });

        if (recommendations?.recommendations) {
            // Clear old recommendations and create new ones
            const existingRecs = await base44.asServiceRole.entities.ConnectionRecommendation.filter({ user_email: { '$eq': user_email } });
            for (const rec of existingRecs) {
                await base44.asServiceRole.entities.ConnectionRecommendation.delete(rec.id);
            }

            const newRecs = recommendations.recommendations.map(rec => ({
                ...rec,
                user_email,
                status: 'active',
                expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7-day expiry
            }));
            
            if (newRecs.length > 0) {
              await base44.asServiceRole.entities.ConnectionRecommendation.bulkCreate(newRecs);
            }
        }

        return Response.json({ success: true, count: recommendations?.recommendations?.length || 0 });

    } catch (error) {
        console.error('Recommendation generation error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});