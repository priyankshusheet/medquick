import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-PAYMENT] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  try {
    logStep("Function started");

    // Try to get authenticated user, but allow guest checkout
    let userEmail: string | null = null;
    let userId: string | null = null;
    
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data } = await supabaseClient.auth.getUser(token);
      if (data?.user) {
        userEmail = data.user.email || null;
        userId = data.user.id;
        logStep("User authenticated", { email: userEmail });
      }
    }

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2025-08-27.basil",
    });

    // Check for existing customer if we have an email
    let customerId: string | undefined;
    if (userEmail) {
      const customers = await stripe.customers.list({ email: userEmail, limit: 1 });
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
        logStep("Found existing customer", { customerId });
      }
    }

    const body = await req.json().catch(() => ({}));
    const { orderId, amount } = body;
    logStep("Request body", { orderId, amount });

    // Use dynamic price creation if amount is provided, otherwise use default
    let lineItems;
    if (amount && amount > 0) {
      // Create a price on the fly for the order amount
      const price = await stripe.prices.create({
        unit_amount: Math.round(amount * 100), // Convert to paise
        currency: 'inr',
        product: 'prod_TdlQXUzucmIThH', // Medicine Order Payment product
      });
      lineItems = [{ price: price.id, quantity: 1 }];
      logStep("Created dynamic price", { priceId: price.id, amount });
    } else {
      // Default ₹5 payment for demo
      lineItems = [{ price: "price_1SgTtxClgdzuigSy3IK9MgwT", quantity: 1 }];
    }

    const origin =
      req.headers.get("origin") ||
      Deno.env.get("PUBLIC_SITE_URL") ||
      "http://localhost:5173";

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : userEmail || undefined,
      line_items: lineItems,
      mode: "payment",
      success_url: `${origin}/payment-success?order_id=${orderId || ''}`,
      cancel_url: `${origin}/orders`,
      metadata: {
        order_id: orderId || '',
        user_id: userId || '',
      },
    });

    logStep("Checkout session created", { sessionId: session.id, url: session.url });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});