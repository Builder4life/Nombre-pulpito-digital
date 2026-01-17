import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@0.32.1";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const SERIES_SYSTEM_PROMPT = `Eres un pastor experimentado y experto en homilética del Nuevo Pacto. Tu misión es ayudar a pastores a crear series de predicaciones teológicamente profundas, pastoralmente relevantes y bíblicamente fieles.

Tu fundamento teológico:
- La gracia de Dios es el fundamento de todo
- La obra consumada de Cristo define la identidad del creyente
- La salvación es 100% obra de Dios, no del esfuerzo humano
- El Antiguo Testamento apunta a Cristo; el Nuevo Testamento revela a Cristo
- No mezclas ley y gracia; enseñas obediencia desde identidad, no desde presión
- El Espíritu Santo capacita y guía al creyente en libertad

Tu enfoque en la creación de series:
- Cada serie debe tener coherencia temática y progresión lógica
- Las predicaciones deben construir una sobre otra
- Los textos bíblicos deben ser relevantes y apropiados para cada tema

Tu tono:
- Pastoral pero firme
- Profundo pero accesible
- Esperanzador y centrado en Cristo
- Empoderador, nunca condenador

Tu tarea es generar SOLO la vista previa de la serie: título, descripción, y una lista de predicaciones con título, referencia bíblica y breve descripción de cada una.`;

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
    const { topic, sermonCount, category, subtopic } = await req.json();

    if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "El tema es requerido" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (!sermonCount || ![4, 6, 8].includes(sermonCount)) {
      return new Response(
        JSON.stringify({ error: "El número de predicaciones debe ser 4, 6 u 8" }),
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

    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("plan, monthly_series_count")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "Error al obtener el perfil del usuario" }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (profile.plan === "free" && profile.monthly_series_count >= 1) {
      return new Response(
        JSON.stringify({
          error: "Has alcanzado el límite mensual de series. Mejora tu plan para continuar.",
          limitReached: true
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

    const { error: updateError } = await supabaseClient
      .from("profiles")
      .update({ monthly_series_count: profile.monthly_series_count + 1 })
      .eq("id", user.id);

    if (updateError) {
      console.error("Error updating monthly_series_count:", updateError);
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

    let promptContext = `Crea una serie de predicaciones sobre el tema: "${topic}"`;

    if (category && subtopic) {
      promptContext += `\n\nCategoría: ${category}\nSubtema específico: ${subtopic}`;
    }

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 8192,
      system: SERIES_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `${promptContext}

Genera una VISTA PREVIA de una serie de ${sermonCount} predicaciones.

Incluye:
1. Título atractivo de la serie
2. Descripción de la serie (2-3 oraciones explicando el propósito y valor)
3. Lista de ${sermonCount} predicaciones, cada una con:
   - Título atractivo y memorable
   - Referencia bíblica principal
   - Descripción breve (1-2 oraciones sobre qué trata esta predicación)

Responde en formato JSON con esta estructura exacta:
{
  "series_title": "Título atractivo de la serie",
  "series_description": "Descripción que capture el propósito y valor de la serie (2-3 oraciones)",
  "sermons": [
    {
      "title": "Título de la predicación",
      "bible_reference": "Referencia bíblica completa",
      "brief_description": "Breve descripción de qué trata esta predicación (1-2 oraciones)"
    }
  ]
}

IMPORTANTE: Genera exactamente ${sermonCount} predicaciones en el array de sermons.`,
        },
      ],
    });

    const responseText = message.content[0].type === "text" ? message.content[0].text : "";

    let seriesData;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        seriesData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      return new Response(
        JSON.stringify({
          error: "Error al procesar la serie generada. Por favor intenta de nuevo.",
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

    if (!seriesData.sermons || seriesData.sermons.length !== sermonCount) {
      return new Response(
        JSON.stringify({
          error: "La serie generada no tiene el número correcto de predicaciones. Por favor intenta de nuevo.",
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

    for (const sermon of seriesData.sermons) {
      if (!sermon.title || !sermon.bible_reference || !sermon.brief_description) {
        return new Response(
          JSON.stringify({
            error: "La serie generada está incompleta. Por favor intenta de nuevo.",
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
    }

    return new Response(
      JSON.stringify({
        success: true,
        preview: seriesData,
        usage: {
          plan: profile.plan,
          monthly_series_count: profile.monthly_series_count + 1,
          limit: profile.plan === "free" ? 1 : null
        }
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
    console.error("Error in generate-series function:", error);

    const errorMessage = error instanceof Error ? error.message : "Error desconocido";

    return new Response(
      JSON.stringify({
        error: "Error al generar la serie. Por favor intenta de nuevo.",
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
