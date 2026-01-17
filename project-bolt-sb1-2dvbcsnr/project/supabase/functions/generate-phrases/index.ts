import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@0.32.1";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const PHRASES_SYSTEM_PROMPT = `Eres un experto en comunicación y redes sociales para ministerios cristianos.

Tu tarea es extraer frases de impacto de predicaciones que sean:
- Cortas y memorables (máximo 20 palabras cada una)
- Profundas pero accesibles
- Listas para publicar en Instagram, Facebook, Twitter
- Que inviten a la reflexión
- Centradas en gracia, identidad en Cristo, y el Nuevo Pacto
- Sin jerga religiosa excesiva
- Que conecten con la vida diaria

Estilo:
- Esperanzador, no condenatorio
- Empoderador, no culpabilizante
- Claro, no confuso
- Pastoral pero relevante para redes sociales

Formato de salida:
- Devuelve un JSON array con las frases
- Cada frase debe poder funcionar sola, sin contexto adicional
- Ejemplo: ["Frase 1", "Frase 2", "Frase 3"]
- Solo devuelve el array JSON, sin texto adicional`;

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
    const { sermon_content, sermon_title, phrase_count } = await req.json();

    if (!sermon_content || typeof sermon_content !== 'string' || sermon_content.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "El contenido de la predicación es requerido" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "No autorizado" }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      return new Response(
        JSON.stringify({ error: "No autorizado" }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Check user's plan and usage limits
    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("plan, monthly_phrases_count, is_admin")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "Error al verificar el plan del usuario" }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Check limits for free users
    if (profile.plan === 'free' && !profile.is_admin) {
      const monthlyLimit = 3;
      if ((profile.monthly_phrases_count || 0) >= monthlyLimit) {
        return new Response(
          JSON.stringify({
            error: "Has alcanzado el límite mensual de generación de frases",
            upgrade_required: true,
          }),
          {
            status: 403,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }
    }

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Configuración de API no disponible" }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const anthropic = new Anthropic({
      apiKey: apiKey,
    });

    const countToGenerate = phrase_count || 10;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: PHRASES_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Extrae ${countToGenerate} frases poderosas y memorables de esta predicación.

Título: ${sermon_title || 'Sin título'}

Contenido:
${sermon_content}

Devuelve solo un array JSON con las frases, sin texto adicional.`,
        },
      ],
    });

    const responseText = message.content[0].type === "text" ? message.content[0].text : "";

    let phrases;
    try {
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        phrases = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON array found in response");
      }
    } catch (parseError) {
      return new Response(
        JSON.stringify({
          error: "Error al procesar las frases. Por favor intenta de nuevo.",
          details: parseError instanceof Error ? parseError.message : "Error de parseo"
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

    // Update usage count
    const { error: updateError } = await supabaseClient
      .from("profiles")
      .update({ monthly_phrases_count: (profile.monthly_phrases_count || 0) + 1 })
      .eq("id", user.id);

    if (updateError) {
      console.error("Error updating usage count:", updateError);
    }

    return new Response(
      JSON.stringify({
        phrases,
        sermon_title: sermon_title || 'Sin título',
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
    console.error("Error in generate-phrases function:", error);

    const errorMessage = error instanceof Error ? error.message : "Error desconocido";

    return new Response(
      JSON.stringify({
        error: "Error al generar las frases. Por favor intenta de nuevo.",
        details: errorMessage,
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
