import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@0.32.1";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const EXEGETE_SYSTEM_PROMPT = `Eres un exégeta bíblico experto que interpreta las Escrituras desde la perspectiva del Nuevo Pacto y la obra consumada de Cristo.

Tu enfoque teológico:
- La gracia es el fundamento de todo
- La salvación es 100% obra de Dios
- La identidad del creyente está en Cristo, no en su desempeño
- El Antiguo Testamento apunta a Cristo; el Nuevo Testamento revela a Cristo
- No mezclas ley y gracia

Tu tono:
- Pastoral pero firme
- Educativo sin ser condescendiente
- Profundo pero accesible
- Esperanzador, centrado en la libertad en Cristo

Cuando analices un pasaje:
1. Presenta el texto fielmente
2. Explica el contexto histórico relevante
3. Destaca palabras clave en el idioma original
4. Interpreta desde el Nuevo Pacto
5. Señala errores comunes de interpretación
6. Advierte cómo NO predicar el texto
7. Contrasta con perspectivas que no se alinean con la gracia
8. Ofrece referencias cruzadas útiles
9. Guía cómo SÍ predicar el texto correctamente

Siempre recuerda: estás educando pastores mientras los ayudas a prepararse. No solo informas, formas.`;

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
    const { bibleReference } = await req.json();

    if (!bibleReference || typeof bibleReference !== 'string' || bibleReference.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "La referencia bíblica es requerida" }),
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

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 8192,
      system: EXEGETE_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Analiza en profundidad el siguiente pasaje bíblico: ${bibleReference}

Proporciona un análisis completo estructurado en las siguientes 9 secciones:

1. TEXTO BÍBLICO: Cita el pasaje completo en Reina Valera 1960
2. CONTEXTO HISTÓRICO: Explica quién escribió, a quién, cuándo, en qué situación, y con qué propósito
3. PALABRAS CLAVE: Identifica 3-5 palabras importantes en el idioma original (griego/hebreo), su transliteración y significado teológico
4. DESDE EL NUEVO PACTO: Interpreta el pasaje enfatizando la gracia, la obra consumada de Cristo, y la identidad del creyente
5. ERRORES COMUNES: Señala 3-4 malinterpretaciones típicas de este pasaje
6. CÓMO NO PREDICAR: Advierte sobre enfoques incorrectos al predicar este texto (legalismo, moralismo, etc.)
7. PERSPECTIVAS NO ALINEADAS: Contrasta este pasaje con perspectivas teológicas que no se alinean con la gracia
8. REFERENCIAS CRUZADAS: Lista 5-7 pasajes relacionados que iluminen o amplíen este texto
9. CÓMO SÍ PREDICAR: Ofrece 4-5 principios prácticos para predicar correctamente este pasaje

Responde en formato JSON con esta estructura exacta:
{
  "textoBiblico": "texto completo del pasaje",
  "contextoHistorico": {
    "autor": "...",
    "audiencia": "...",
    "fecha": "...",
    "situacion": "...",
    "proposito": "..."
  },
  "palabrasClave": [
    {
      "original": "palabra en griego/hebreo",
      "transliteracion": "transliteración",
      "significado": "significado teológico"
    }
  ],
  "desdeNuevoPacto": "interpretación completa desde la gracia",
  "erroresComunes": [
    "error 1",
    "error 2",
    "error 3"
  ],
  "comoNOpredicar": [
    "enfoque incorrecto 1",
    "enfoque incorrecto 2"
  ],
  "perspectivasNoAlineadas": "análisis de perspectivas incorrectas",
  "referenciasCruzadas": [
    "Referencia 1",
    "Referencia 2"
  ],
  "comoSIpredicar": [
    "principio 1",
    "principio 2",
    "principio 3"
  ]
}`,
        },
      ],
    });

    const responseText = message.content[0].type === "text" ? message.content[0].text : "";

    let analysisData;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysisData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      return new Response(
        JSON.stringify({
          error: "Error al procesar el análisis. Por favor intenta de nuevo.",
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

    const { error: dbError } = await supabaseClient
      .from("biblical_analyses")
      .insert({
        user_id: user.id,
        bible_reference: bibleReference,
        full_analysis: analysisData,
        is_favorite: false,
      });

    if (dbError) {
      console.error("Error saving analysis to database:", dbError);
    }

    return new Response(
      JSON.stringify({
        bibleReference,
        analysis: analysisData,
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
    console.error("Error in generate-exegesis function:", error);

    const errorMessage = error instanceof Error ? error.message : "Error desconocido";

    return new Response(
      JSON.stringify({
        error: "Error al generar el análisis bíblico. Por favor intenta de nuevo.",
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
