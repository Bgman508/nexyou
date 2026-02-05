import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { memory_id } = await req.json();

        if (!memory_id) {
            return Response.json({ error: 'Memory ID is required' }, { status: 400 });
        }

        const memory = await base44.entities.ContactMemory.get(memory_id);
        if (!memory) {
            return Response.json({ error: 'Memory not found' }, { status: 404 });
        }

        const prompt = `
            Analyze this connection memory and generate insights.
            - Connection Context: ${memory.memory_data?.context || 'N/A'}
            - Meeting Date: ${memory.memory_data?.meeting_date || 'N/A'}
            - Meeting Location: ${memory.memory_data?.meeting_location || 'N/A'}
            - Event Name: ${memory.memory_data?.event_name || 'N/A'}
            - Interaction History: ${memory.interaction_history?.map(h => h.details).join(', ') || 'N/A'}

            Based on this, provide the following in JSON format:
            1. "summary": A one-sentence summary of how you met.
            2. "smart_tags": An array of 3-5 relevant lowercase tags (e.g., "sxsw_2025", "tech_networking", "austin_tx").
            3. "follow_up_suggestions": An array of 1-2 follow-up suggestions, each with:
                - "suggestion_text": A short action phrase (e.g., "Send a follow-up in 3 days").
                - "draft_message": A personalized, ready-to-send message.
                - "send_at": An ISO string for a suggested follow-up time (e.g., 3 days from now).
        `;
        
        const threeDaysFromNow = new Date();
        threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

        const llmResponse = await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt,
            response_json_schema: {
                type: "object",
                properties: {
                    summary: { type: "string" },
                    smart_tags: { type: "array", items: { type: "string" } },
                    follow_up_suggestions: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                suggestion_text: { type: "string" },
                                draft_message: { type: "string" },
                                send_at: { type: "string", format: "date-time" }
                            }
                        }
                    }
                }
            }
        });

        const existingInsights = memory.ai_insights || {};
        const updatedInsights = {
            ...existingInsights,
            summary: llmResponse.summary || `Met via ${memory.memory_data.context}`,
            smart_tags: [...new Set([...(existingInsights.smart_tags || []), ...(llmResponse.smart_tags || [])])],
            follow_up_suggestions: llmResponse.follow_up_suggestions || [{
                suggestion_text: 'Send a follow-up',
                draft_message: `Hey @${memory.contact_handle}, it was great connecting with you!`,
                send_at: threeDaysFromNow.toISOString()
            }]
        };

        const updatedMemory = await base44.entities.ContactMemory.update(memory.id, {
            ai_insights: updatedInsights,
            last_updated: new Date().toISOString()
        });

        return Response.json({ success: true, memory: updatedMemory });
    } catch (error) {
        console.error('Error generating memory insights:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});