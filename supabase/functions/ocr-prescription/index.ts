import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageBase64 } = await req.json();
    
    if (!imageBase64) {
      return new Response(
        JSON.stringify({ error: 'No image provided' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const apiKey = Deno.env.get('GOOGLE_VISION_API_KEY');
    if (!apiKey) {
      console.error('GOOGLE_VISION_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'OCR service not configured' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    // Call Google Vision API
    const visionResponse = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{
            image: { content: imageBase64.replace(/^data:image\/\w+;base64,/, '') },
            features: [
              { type: 'TEXT_DETECTION' },
              { type: 'DOCUMENT_TEXT_DETECTION' }
            ]
          }]
        })
      }
    );

    const visionData = await visionResponse.json();
    console.log('Vision API response received');

    if (visionData.error) {
      console.error('Vision API error:', visionData.error);
      return new Response(
        JSON.stringify({ error: visionData.error.message }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    const fullText = visionData.responses?.[0]?.fullTextAnnotation?.text || 
                     visionData.responses?.[0]?.textAnnotations?.[0]?.description || '';

    // Extract medicines using pattern matching
    const medicines = extractMedicines(fullText);
    const patientName = extractPatientName(fullText);
    const doctorName = extractDoctorName(fullText);

    return new Response(
      JSON.stringify({
        success: true,
        extractedText: fullText,
        medicines,
        patientName,
        doctorName
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('OCR Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'OCR processing failed' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

function extractMedicines(text: string): Array<{ name: string; dosage?: string; frequency?: string; quantity?: string }> {
  const medicines: Array<{ name: string; dosage?: string; frequency?: string; quantity?: string }> = [];
  const lines = text.split('\n');
  
  // Common medicine patterns
  const medicinePatterns = [
    /(?:Tab\.|Tablet|Cap\.|Capsule|Syp\.|Syrup|Inj\.|Injection|Oint\.|Ointment|Drops?)\s*[:\-]?\s*([A-Za-z0-9\s\-]+?)(?:\s+(\d+\s*(?:mg|ml|gm|mcg|%)?))?\s*(?:(\d+\s*(?:x|×)\s*\d+|\d+\s*(?:OD|BD|TDS|QID|SOS|HS|PRN|daily|twice|thrice)?))?/gi,
    /(\w+(?:\s+\w+)?)\s+(\d+\s*(?:mg|ml|gm|mcg|%))\s*(?:[-–]\s*)?(\d+\s*(?:tab|cap|ml|days?)?)?/gi,
    /^\d+[.)]\s*([A-Za-z][A-Za-z0-9\s\-]+?)(?:\s+(\d+\s*(?:mg|ml|gm|mcg|%)?))?/gm
  ];

  // Common medicine name endings/patterns
  const medicineKeywords = ['cin', 'zole', 'pril', 'artan', 'olol', 'statin', 'mycin', 'cillin', 'tide', 'pam', 'zepam', 'pine', 'dine', 'mine', 'phen', 'idol', 'nib', 'mab', 'vir', 'navir'];
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.length < 3) continue;

    // Check for numbered items (prescription format)
    const numberedMatch = trimmedLine.match(/^\d+[.)]\s*(.+)/);
    if (numberedMatch) {
      const medicineText = numberedMatch[1];
      const dosageMatch = medicineText.match(/(\d+\s*(?:mg|ml|gm|mcg|%))/i);
      const freqMatch = medicineText.match(/(OD|BD|TDS|QID|SOS|HS|PRN|once|twice|thrice|daily|morning|night|evening)/i);
      const qtyMatch = medicineText.match(/(?:for\s+)?(\d+)\s*(?:days?|weeks?|months?|tabs?|caps?)/i);
      
      medicines.push({
        name: medicineText.split(/\s+\d/)[0].trim(),
        dosage: dosageMatch?.[1],
        frequency: freqMatch?.[1],
        quantity: qtyMatch?.[1]
      });
      continue;
    }

    // Check for Tab/Cap prefix
    const prefixMatch = trimmedLine.match(/(?:Tab\.|Tablet|Cap\.|Capsule|Syp\.|Syrup)\s*[:\-]?\s*([A-Za-z0-9\s\-]+)/i);
    if (prefixMatch) {
      const dosageMatch = trimmedLine.match(/(\d+\s*(?:mg|ml|gm|mcg|%))/i);
      const freqMatch = trimmedLine.match(/(OD|BD|TDS|QID|SOS|HS|PRN|once|twice|thrice|daily)/i);
      
      medicines.push({
        name: prefixMatch[1].trim(),
        dosage: dosageMatch?.[1],
        frequency: freqMatch?.[1]
      });
      continue;
    }

    // Check for medicine keywords
    for (const keyword of medicineKeywords) {
      if (trimmedLine.toLowerCase().includes(keyword)) {
        const words = trimmedLine.split(/\s+/);
        const medicineWord = words.find(w => w.toLowerCase().includes(keyword));
        if (medicineWord && medicineWord.length > 3) {
          const dosageMatch = trimmedLine.match(/(\d+\s*(?:mg|ml|gm|mcg|%))/i);
          medicines.push({
            name: medicineWord,
            dosage: dosageMatch?.[1]
          });
          break;
        }
      }
    }
  }

  // Deduplicate
  const seen = new Set();
  return medicines.filter(m => {
    const key = m.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function extractPatientName(text: string): string | null {
  const patterns = [
    /(?:Patient|Name|Pt\.?)\s*[:\-]?\s*([A-Za-z\s]+?)(?:\n|,|Age|DOB|Date)/i,
    /(?:Mr\.|Mrs\.|Ms\.|Dr\.)\s+([A-Za-z\s]+?)(?:\n|,|Age)/i
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].trim();
  }
  return null;
}

function extractDoctorName(text: string): string | null {
  const patterns = [
    /(?:Dr\.|Doctor)\s*[:\-]?\s*([A-Za-z\s]+?)(?:\n|,|MD|MBBS|Reg)/i,
    /(?:Prescribed by|Physician)\s*[:\-]?\s*([A-Za-z\s]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].trim();
  }
  return null;
}
