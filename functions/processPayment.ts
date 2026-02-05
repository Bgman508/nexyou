import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { amount, recipient_handle, payment_method, message } = await req.json();

        if (!amount || !recipient_handle || !payment_method) {
            return Response.json({ error: 'Missing required payment fields' }, { status: 400 });
        }

        // Mock payment processing
        const paymentId = `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 1500));

        // Mock successful payment
        const payment = {
            id: paymentId,
            sender_email: user.email,
            recipient_handle: recipient_handle,
            amount: amount,
            payment_method: payment_method,
            message: message || '',
            status: 'completed',
            created_at: new Date().toISOString()
        };

        return Response.json({
            success: true,
            payment: payment,
            transaction_id: paymentId
        });

    } catch (error) {
        console.error('Payment processing error:', error);
        return Response.json({ 
            success: false,
            error: 'Payment processing failed' 
        }, { status: 500 });
    }
});