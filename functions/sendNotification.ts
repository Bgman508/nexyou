import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // This function can be called by other backend functions or webhooks
    // So we use service role by default
    const { 
      user_email, 
      type, 
      title, 
      message, 
      data = {},
      channels = ['in_app', 'push']
    } = await req.json();

    if (!user_email || !type || !title || !message) {
      return Response.json({ 
        error: 'Missing required fields: user_email, type, title, message' 
      }, { status: 400 });
    }

    // Get user's notification preferences
    let userPrefs = null;
    try {
      const prefs = await base44.asServiceRole.entities.NotificationPreference.filter({
        user_email: { '$eq': user_email }
      });
      if (prefs.length > 0) {
        userPrefs = prefs[0];
      }
    } catch (error) {
      console.warn('Could not fetch user notification preferences:', error);
    }

    // Check if user wants this type of notification
    let enabledChannels = channels;
    if (userPrefs && userPrefs.notification_types && userPrefs.notification_types[type]) {
      const typePrefs = userPrefs.notification_types[type];
      if (typePrefs.enabled === false) { // Explicitly check for false
        return Response.json({ 
          success: true, 
          message: 'Notification blocked by user preferences' 
        });
      }
      enabledChannels = typePrefs.channels || channels;
    }

    // Check quiet hours
    const now = new Date();
    let isQuietHours = false;
    if (userPrefs?.quiet_hours?.enabled) {
      const userTime = now.toLocaleTimeString('en-US', { 
        timeZone: userPrefs.quiet_hours.timezone || 'UTC',
        hour12: false 
      });
      isQuietHours = isTimeInRange(userTime, userPrefs.quiet_hours.start_time, userPrefs.quiet_hours.end_time);
    }
    
    const isEmergency = ['safety_alert', 'emergency_checkin'].includes(type);
    
    if (isQuietHours && !isEmergency && !userPrefs?.emergency_override) {
      enabledChannels = enabledChannels.filter(channel => channel !== 'push' && channel !== 'sms');
    }

    // Create notification record
    const notification = await base44.asServiceRole.entities.Notification.create({
      user_email: user_email,
      type: type,
      title: title,
      message: message,
      data: data,
      channels: enabledChannels,
      delivery_status: 'pending'
    });

    // Send through enabled channels (Simulated)
    const deliveryResults = {};
    for (const channel of enabledChannels) {
        deliveryResults[channel] = { success: true, message: `${channel} sent (simulated)` };
    }

    // Update notification status
    await base44.asServiceRole.entities.Notification.update(notification.id, {
      delivery_status: 'delivered',
      is_pushed: deliveryResults.push?.success || false
    });

    return Response.json({
      success: true,
      notification_id: notification.id,
      delivered_channels: Object.keys(deliveryResults)
    });

  } catch (error) {
    console.error('Send Notification Error:', error);
    return Response.json({ 
      error: error.message || 'Internal server error' 
    }, { status: 500 });
  }
});

// Helper function to check if current time is in quiet hours range
function isTimeInRange(currentTime, startTime, endTime) {
  const current = timeToMinutes(currentTime);
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  
  if (start <= end) {
    return current >= start && current <= end;
  } else {
    // Range crosses midnight
    return current >= start || current <= end;
  }
}

function timeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}