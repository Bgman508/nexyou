
import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { automationRule, context } = await req.json();

        // Validate automation rule
        if (!automationRule || !automationRule.action) {
            return Response.json({ error: 'Invalid automation rule' }, { status: 400 });
        }

        let shouldTrigger = false;

        // Check trigger conditions
        switch (automationRule.trigger_type) {
            case 'schedule':
                shouldTrigger = checkScheduleTrigger(automationRule.trigger_config.schedule, context);
                break;
            case 'location':
                shouldTrigger = checkLocationTrigger(automationRule.trigger_config.location, context);
                break;
            case 'event':
                shouldTrigger = checkEventTrigger(automationRule.trigger_config.event, context);
                break;
            case 'qr_scan_context':
                shouldTrigger = true; // QR scan contexts are always triggered when called
                break;
            default:
                return Response.json({ error: 'Unknown trigger type' }, { status: 400 });
        }

        if (!shouldTrigger) {
            return Response.json({ triggered: false, reason: 'Trigger conditions not met' });
        }

        // Execute the action
        const result = await executeAction(base44, automationRule.action, context);

        // Log the automation execution
        console.log(`Automation executed: ${automationRule.name}`, result);

        return Response.json({
            triggered: true,
            action_executed: true,
            result: result
        });

    } catch (error) {
        console.error('Automation processing error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});

function checkScheduleTrigger(scheduleConfig, context) {
    if (!scheduleConfig || !context.currentTime) return false;

    const now = new Date(context.currentTime);
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'short' }).toLowerCase(); // mon, tue, etc.
    const currentTime = now.toTimeString().substring(0, 5); // HH:MM

    // Check if today is in the allowed days
    if (scheduleConfig.days && !scheduleConfig.days.includes(currentDay)) {
        return false;
    }

    // Check if current time is within the allowed range
    if (scheduleConfig.start_time && scheduleConfig.end_time) {
        return currentTime >= scheduleConfig.start_time && currentTime <= scheduleConfig.end_time;
    }

    return true;
}

function checkLocationTrigger(locationConfig, context) {
    if (!locationConfig || !context.userLocation) return false;

    const distance = calculateDistance(
        context.userLocation.latitude,
        context.userLocation.longitude,
        locationConfig.latitude,
        locationConfig.longitude
    );

    return distance <= (locationConfig.radius || 100); // Default 100m radius
}

function checkEventTrigger(eventConfig, context) {
    if (!eventConfig || !context.currentTime) return false;

    const now = new Date(context.currentTime);
    const startDate = new Date(eventConfig.start_date);
    const endDate = new Date(eventConfig.end_date);

    // Ensure comparison is inclusive of the end date, typically events are inclusive
    // Adjust end date to the very end of the day if it only specifies a date
    endDate.setHours(23, 59, 59, 999);

    return now >= startDate && now <= endDate;
}

async function executeAction(base44, action, context) {
    // Update the user's handle profile based on the automation action
    if (action.route_type && action.route_value) {
        // This would update the active profile or routes
        // For now, we'll just log what would happen
        return {
            action_type: 'route_update',
            route_type: action.route_type,
            route_value: action.route_value,
            custom_message: action.custom_message
        };
    }

    return { action_type: 'unknown', details: action };
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
}
