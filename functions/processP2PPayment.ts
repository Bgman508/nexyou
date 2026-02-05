
import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { recipient_email, amount, currency = 'USD', message, payment_method } = await req.json();

    if (!recipient_email || !amount || !payment_method) {
      return Response.json({ 
        error: 'Missing required fields: recipient_email, amount, payment_method' 
      }, { status: 400 });
    }

    // Get sender's handle
    const senderHandles = await base44.entities.Handle.filter({
      owner_email: { '$eq': user.email }
    });

    if (senderHandles.length === 0) {
      return Response.json({ error: 'Sender handle not found' }, { status: 404 });
    }

    // Get recipient's handle
    const recipientHandles = await base44.entities.Handle.filter({
      owner_email: { '$eq': recipient_email }
    });

    if (recipientHandles.length === 0) {
      return Response.json({ error: 'Recipient handle not found' }, { status: 404 });
    }

    // Create payment record
    const payment = await base44.asServiceRole.entities.Payment.create({
      sender_email: user.email,
      recipient_email: recipient_email,
      sender_handle: senderHandles[0].handle,
      recipient_handle: recipientHandles[0].handle,
      amount: Math.round(amount * 100), // Convert to cents
      currency: currency,
      payment_method: payment_method,
      status: 'pending',
      message: message || '',
      payment_type: 'tip',
      metadata: {
        connection_context: 'p2p_transfer',
        external_transaction_id: `P2P_${Date.now()}`
      },
      processing_fee: Math.round(amount * 100 * 0.029) // 2.9% fee
    });

    // Simulate payment processing based on method
    let paymentResult = { success: true, transaction_id: `TXN_${Date.now()}` };
    
    switch (payment_method) {
      case 'venmo':
        // In real implementation, integrate with Venmo API
        paymentResult = await simulateVenmoPayment(amount, recipient_email);
        break;
      case 'stripe':
        // In real implementation, integrate with Stripe
        paymentResult = await simulateStripePayment(amount, recipient_email);
        break;
      case 'bitcoin':
        // In real implementation, integrate with Bitcoin network
        paymentResult = await simulateBitcoinPayment(amount, recipient_email);
        break;
      default:
        paymentResult = { success: false, error: 'Unsupported payment method' };
    }

    // Update payment status
    const finalStatus = paymentResult.success ? 'completed' : 'failed';
    await base44.asServiceRole.entities.Payment.update(payment.id, {
      status: finalStatus,
      metadata: {
        ...payment.metadata,
        external_transaction_id: paymentResult.transaction_id,
        error_message: paymentResult.error
      }
    });

    if (paymentResult.success) {
      // Send notification to recipient
      await base44.asServiceRole.functions.invoke('sendNotification', {
        user_email: recipient_email,
        type: 'payment_received',
        title: 'Payment Received',
        message: `You received $${(amount).toFixed(2)} from @${senderHandles[0].handle}`,
        data: {
          sender_handle: senderHandles[0].handle,
          sender_email: user.email,
          amount: amount,
          payment_method: payment_method,
          action_url: '/PaymentHistory'
        }
      });

      return Response.json({
        success: true,
        payment_id: payment.id,
        transaction_id: paymentResult.transaction_id,
        amount: amount,
        currency: currency,
        recipient: recipientHandles[0].handle
      });
    } else {
      return Response.json({
        success: false,
        error: paymentResult.error || 'Payment processing failed',
        payment_id: payment.id
      }, { status: 400 });
    }

  } catch (error) {
    console.error('P2P Payment Error:', error);
    return Response.json({ 
      error: error.message || 'Internal server error' 
    }, { status: 500 });
  }
});

// Simulated payment processors (replace with real integrations)
async function simulateVenmoPayment(amount, recipient) {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 95% success rate for simulation
  if (Math.random() > 0.05) {
    return {
      success: true,
      transaction_id: `VENMO_${Date.now()}`
    };
  } else {
    return {
      success: false,
      error: 'Venmo payment declined'
    };
  }
}

async function simulateStripePayment(amount, recipient) {
  await new Promise(resolve => setTimeout(resolve, 800));
  
  if (Math.random() > 0.02) {
    return {
      success: true,
      transaction_id: `STRIPE_${Date.now()}`
    };
  } else {
    return {
      success: false,
      error: 'Insufficient funds'
    };
  }
}

async function simulateBitcoinPayment(amount, recipient) {
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  if (Math.random() > 0.1) {
    return {
      success: true,
      transaction_id: `BTC_${Date.now()}`
    };
  } else {
    return {
      success: false,
      error: 'Bitcoin network congestion'
    };
  }
}
