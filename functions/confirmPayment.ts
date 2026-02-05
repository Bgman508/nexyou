import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import Stripe from 'npm:stripe@15.8.0';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { paymentIntentId } = await req.json();

        if (!paymentIntentId) {
            return Response.json({ error: 'Payment Intent ID is required.' }, { status: 400 });
        }

        // Retrieve the PaymentIntent from Stripe to check its status
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

        if (paymentIntent.status === 'succeeded') {
            // Here you would typically update the Handle entity in your database
            // This part is simulated in the frontend for now, but this is where it would happen.
            // Example:
            // const handle = paymentIntent.metadata.handle;
            // const handleRecords = await base44.asServiceRole.entities.Handle.filter({ handle: { '$eq': handle } });
            // if (handleRecords.length > 0) {
            //     await base44.asServiceRole.entities.Handle.update(handleRecords[0].id, { is_premium: true });
            // }

            return Response.json({ 
                success: true,
                status: paymentIntent.status
            });
        } else {
             return Response.json({ 
                success: false,
                status: paymentIntent.status,
                message: 'Payment has not succeeded yet.'
            });
        }
    } catch (error) {
        console.error('Stripe payment confirmation error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});