import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, hmisEndpoint, prescriptionId } = await req.json();

    switch (action) {
      case 'sync': {
        // Fetch prescriptions from HMIS API
        // This is a template - replace with actual HMIS API integration
        console.log('Syncing from HMIS endpoint:', hmisEndpoint);
        
        // Example: Fetch from HMIS API
        // const hmisResponse = await fetch(hmisEndpoint, {
        //   headers: { 'Authorization': `Bearer ${Deno.env.get('HMIS_API_KEY')}` }
        // });
        // const prescriptions = await hmisResponse.json();

        // For now, return instructions for HMIS integration
        return new Response(
          JSON.stringify({
            success: true,
            message: 'HMIS sync endpoint ready. Configure your HMIS API endpoint and credentials.',
            instructions: [
              '1. Add HMIS_API_KEY to your secrets',
              '2. Provide the HMIS endpoint URL',
              '3. Map HMIS prescription fields to local schema'
            ]
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'fetch-prescription': {
        // Fetch a specific prescription from HMIS
        console.log('Fetching prescription:', prescriptionId);
        
        const { data: prescription, error } = await supabase
          .from('hmis_prescriptions')
          .select(`
            *,
            hmis_prescription_items (
              *,
              medicine:medicines (*)
            )
          `)
          .eq('hmis_id', prescriptionId)
          .maybeSingle();

        if (error) throw error;

        return new Response(
          JSON.stringify({ success: true, prescription }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'update-availability': {
        // Check medicine availability for a prescription
        const { data: items, error: itemsError } = await supabase
          .from('hmis_prescription_items')
          .select('*, medicine:medicines(*)')
          .eq('prescription_id', prescriptionId);

        if (itemsError) throw itemsError;

        for (const item of items || []) {
          // Check if medicine is in stock
          const { data: stock } = await supabase
            .from('inventory_batches')
            .select('quantity')
            .eq('medicine_id', item.medicine_id)
            .gt('quantity', 0)
            .gt('expiry_date', new Date().toISOString().split('T')[0])
            .eq('is_active', true);

          const isAvailable = stock && stock.reduce((sum, b) => sum + b.quantity, 0) >= (item.quantity || 1);

          await supabase
            .from('hmis_prescription_items')
            .update({ is_available: isAvailable })
            .eq('id', item.id);
        }

        return new Response(
          JSON.stringify({ success: true, message: 'Availability updated' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        );
    }
  } catch (error) {
    console.error('HMIS Sync Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
