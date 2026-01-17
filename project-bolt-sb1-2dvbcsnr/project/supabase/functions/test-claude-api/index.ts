import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@0.32.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  console.log("=== TEST CLAUDE API FUNCTION STARTED ===");
  console.log("Request method:", req.method);
  console.log("Request URL:", req.url);

  if (req.method === "OPTIONS") {
    console.log("Handling OPTIONS preflight request");
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    console.log("Step 1: Checking for ANTHROPIC_API_KEY...");
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");

    if (!apiKey) {
      console.error("CRITICAL ERROR: ANTHROPIC_API_KEY is NOT set in environment variables");
      console.error("Available env vars:", Object.keys(Deno.env.toObject()).join(", "));
      return new Response(
        JSON.stringify({
          success: false,
          error: "ANTHROPIC_API_KEY no está configurada",
          message: "La variable de entorno ANTHROPIC_API_KEY no está presente.",
          availableEnvVars: Object.keys(Deno.env.toObject()),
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

    console.log("Step 2: API Key found!");
    console.log("  - API Key length:", apiKey.length);
    console.log("  - API Key prefix:", apiKey.substring(0, 7) + "...");
    console.log("  - API Key suffix:", "..." + apiKey.substring(apiKey.length - 4));

    console.log("Step 3: Initializing Anthropic client...");
    const anthropic = new Anthropic({
      apiKey: apiKey,
    });
    console.log("  - Anthropic client initialized successfully");

    console.log("Step 4: Calling Claude API with simple 'Hola' message...");
    const startTime = Date.now();

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 100,
      messages: [
        {
          role: "user",
          content: "Hola, responde solo con 'Hola desde Claude!'",
        },
      ],
    });

    const endTime = Date.now();
    const duration = endTime - startTime;

    console.log("Step 5: API call successful!");
    console.log("  - Duration:", duration, "ms");
    console.log("  - Response content blocks:", message.content.length);
    console.log("  - Response ID:", message.id);
    console.log("  - Model used:", message.model);

    const responseText = message.content[0].type === "text" ? message.content[0].text : "";
    console.log("  - Response text:", responseText);

    console.log("Step 6: Returning success response");

    return new Response(
      JSON.stringify({
        success: true,
        message: "Claude API está funcionando correctamente!",
        response: responseText,
        metadata: {
          duration_ms: duration,
          model: message.model,
          api_key_prefix: apiKey.substring(0, 7) + "...",
          api_key_length: apiKey.length,
        },
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("=== ERROR OCCURRED ===");
    console.error("Error type:", error?.constructor?.name);
    console.error("Error message:", error instanceof Error ? error.message : "Unknown error");
    console.error("Error stack:", error instanceof Error ? error.stack : "No stack trace");

    // Try to extract more details from the error
    if (error && typeof error === "object") {
      console.error("Error details:");
      for (const [key, value] of Object.entries(error)) {
        console.error(`  ${key}:`, value);
      }
    }

    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    const errorType = error?.constructor?.name || "Unknown";

    return new Response(
      JSON.stringify({
        success: false,
        error: "Error al llamar a Claude API",
        errorType: errorType,
        errorMessage: errorMessage,
        timestamp: new Date().toISOString(),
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
