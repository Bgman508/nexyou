import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import Stripe from 'npm:stripe@15.8.0';

// Input validation
const validatePaymentRequest = (data) => {
    const errors = [];
    
    if (!data || typeof data !== 'object') {
        errors.push('Invalid request body');
        return errors;
    }
    
    if (!data.handle || typeof data.handle !== 'string') {
        errors.push('Handle is required');
    } else if (!/^[a-zA-Z0-9_]{3,20}$/.test(data.handle)) {
        errors.push('Invalid handle format');
    }
    
    if (data.amount !== undefined) {
        if (typeof data.amount !== 'number' || data.amount < 50 || data.amount > 100000) {
            errors.push('Amount must be between $0.50 and $1000.00');
        }
    }
    
    return errors;
};

// Rate limiting for payment intents (prevent abuse)
const paymentRateLimit = new Map();
const PAYMENT_RATE_LIMIT = 3; // 3 payment attempts per hour
const PAYMENT_WINDOW = 60 * 60 * 1000; // 1 hour

const checkPaymentRateLimit = (userEmail) => {
    const now = Date.now();
    const key = `payment-${userEmail}`;
    
    if (!paymentRateLimit.has(key)) {
        paymentRateLimit.set(key, { count: 1, resetTime: now + PAYMENT_WINDOW });
        return true;
    }
    
    const bucket = paymentRateLimit.get(key);
    
    if (now > bucket.resetTime) {
        paymentRateLimit.set(key, { count: 1, resetTime: now + PAYMENT_WINDOW });
        return true;
    }
    
    if (bucket.count >= PAYMENT_RATE_LIMIT) {
        return false;
    }
    
    bucket.count++;
    return true;
};

Deno.serve(async (req) => {
    // Security headers
    const headers = {
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
    };

    try {
        // Initialize Stripe (fail fast if not configured)
        const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');
        if (!stripeSecretKey) {
            console.error('STRIPE_SECRET_KEY not configured');
            return Response.json(
                { error: 'Payment service not available' },
                { status: 503, headers }
            );
        }

        const stripe = new Stripe(stripeSecretKey);

        // Authenticate user
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
        }

        // Rate limiting
        if (!checkPaymentRateLimit(user.email)) {
            return Response.json(
                { error: 'Payment rate limit exceeded. Please try again later.' },
                { status: 429, headers }
            );
        }

        // Parse and validate input
        let requestData;
        try {
            requestData = await req.json();
        } catch (error) {
            return Response.json(
                { error: 'Invalid JSON in request body' },
                { status: 400, headers }
            );
        }

        const validationErrors = validatePaymentRequest(requestData);
        if (validationErrors.length > 0) {
            return Response.json(
                { error: 'Validation failed', details: validationErrors },
                { status: 400, headers }
            );
        }

        const { handle, amount = 9900 } = requestData; // Default $99 for premium handles

        // Create payment intent with comprehensive error handling
        let paymentIntent;
        try {
            paymentIntent = await stripe.paymentIntents.create({
                amount: amount,
                currency: 'usd',
                description: `Premium Handle Purchase: @${handle}`,
                receipt_email: user.email,
                metadata: {
                    userId: user.id,
                    userEmail: user.email,
                    handle: handle,
                    purchaseType: 'premium_handle',
                    timestamp: new Date().toISOString()
                },
                // Add automatic payment methods
                automatic_payment_methods: {
                    enabled: true,
                },
                // Set up for potential future features
                setup_future_usage: 'off_session',
            });
        } catch (stripeError) {
            console.error('Stripe error:', stripeError);
            
            // Return user-friendly error messages
            if (stripeError.type === 'StripeCardError') {
                return Response.json(
                    { error: 'Card error: ' + stripeError.message },
                    { status: 400, headers }
                );
            } else if (stripeError.type === 'StripeRateLimitError') {
                return Response.json(
                    { error: 'Too many requests. Please try again later.' },
                    { status: 429, headers }
                );
            } else if (stripeError.type === 'StripeInvalidRequestError') {
                return Response.json(
                    { error: 'Invalid payment request' },
                    { status: 400, headers }
                );
            } else {
                return Response.json(
                    { error: 'Payment service temporarily unavailable' },
                    { status: 503, headers }
                );
            }
        }

        // Log successful payment intent creation (for monitoring)
        console.log(`Payment intent created for user ${user.email}, handle @${handle}, amount $${amount/100}`);

        return Response.json({ 
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id
        }, { headers });

    } catch (error) {
        console.error('Unexpected error in payment intent creation:', error);
        return Response.json(
            { error: 'An unexpected error occurred' },
            { status: 500, headers }
        );
    }
});