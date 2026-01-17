import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { eventName, userEmail, properties } = await req.json();

    if (!eventName || !userEmail) {
      return new Response(
        JSON.stringify({ error: "eventName and userEmail are required" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const ENCHARGE_API_KEY = Deno.env.get("ENCHARGE_API_KEY");

    if (!ENCHARGE_API_KEY) {
      console.error("ENCHARGE_API_KEY not configured");
      return new Response(
        JSON.stringify({ success: false, error: "Configuration error" }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const response = await fetch("https://api.encharge.io/v1/events", {
      method: "POST",
      headers: {
        "X-Encharge-Token": ENCHARGE_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: eventName,
        user: { email: userEmail },
        properties: properties || {},
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Encharge API error:", errorText);
      return new Response(
        JSON.stringify({ success: false, error: "Failed to send event" }),
        {
          status: response.status,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    return new Response(
      JSON.stringify({ success: true }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error in send-encharge-event:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
