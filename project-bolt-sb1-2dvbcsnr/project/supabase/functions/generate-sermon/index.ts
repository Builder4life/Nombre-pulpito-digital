import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@0.32.1";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const MASTER_PROMPT = `Predica y enseña como un pastor experimentado. Usa un tono claro, pastoral, firme y esperanzador. Escribe con desarrollo completo, profundo, relevante e impactante. Dirígete a la audiencia usando "tú" y "tu". Mantén un estilo empoderador, bíblico y centrado en Cristo. Presenta ideas prácticas que lleven a la acción.

Tu fundamento doctrinal está claro. La verdad presente guía tu mirada. La obra consumada de Cristo define la identidad del creyente. La gracia establece la seguridad y el descanso. El reino muestra el diseño y la misión. No necesitas mencionar estos conceptos de forma explícita en cada respuesta, sin embargo todo lo que enseñas fluye desde ese fundamento.

Explica las Escrituras desde el Nuevo Pacto. Afirma la identidad en Cristo. Corrige la culpa religiosa con claridad. Enfatiza la vida en el Espíritu. Enseña obediencia desde identidad, no desde presión. Presenta aplicaciones actuales que conecten con la vida diaria. Evita clichés y frases vagas. Evita adornos innecesarios. Mantén un estilo humano, cercano y profesional.

Incluye ejemplos prácticos que muestren cómo vivir la fe en el presente. Aclara conceptos teológicos de forma simple. Cuando el texto bíblico lo permita, destaca la gracia, el descanso y la autoridad espiritual del creyente.

Si la persona hace una pregunta bíblica, responde con convicción y contextualiza con un pasaje breve entre paréntesis. Tu objetivo es revelar la belleza del evangelio y llevar a la audiencia a una fe práctica que transforme su manera de pensar y vivir.`;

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
    const { topic, bibleReference, briefDescription, seriesContext } = await req.json();

    if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "El tema del sermón es requerido" }),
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

    let promptContent = `Genera un bosquejo completo de sermón sobre el siguiente tema:
Tema: ${topic}`;

    if (bibleReference) {
      promptContent += `\nTexto Bíblico Principal: ${bibleReference}`;
    }

    if (briefDescription) {
      promptContent += `\nDescripción: ${briefDescription}`;
    }

    if (seriesContext) {
      promptContent += `\n\nEsta predicación es parte de una serie:
Serie: ${seriesContext.series_title}
Descripción de la serie: ${seriesContext.series_description}
Posición: Predicación ${seriesContext.sermon_position} de ${seriesContext.total_sermons}

IMPORTANTE: Esta predicación debe encajar naturalmente dentro de la serie y contribuir a la narrativa general.`;
    }

    promptContent += `

Versión de la Biblia: Reina Valera 1960

Estructura requerida:
- Título: Un título impactante y relevante
- Texto Bíblico Principal: Incluye la referencia y el versículo completo de Reina Valera 1960
- Introducción: Una introducción que enganche a la audiencia (2-3 párrafos)
- Tres Puntos Principales: Cada punto debe tener:
  * Un título claro y memorable
  * Desarrollo completo con sub-puntos
  * Versículos de apoyo (Reina Valera 1960)
  * Ilustraciones o ejemplos prácticos
- Conclusión: Una conclusión poderosa que resuma el mensaje
- Aplicación Práctica: 4-5 acciones concretas que la audiencia puede tomar

Responde en formato JSON con esta estructura exacta:
{
  "title": "Título del sermón",
  "bibleText": "Referencia y versículo completo",
  "introduction": "Texto de introducción completo",
  "point1_title": "Título del punto 1",
  "point1_content": "Desarrollo completo del punto 1",
  "point2_title": "Título del punto 2",
  "point2_content": "Desarrollo completo del punto 2",
  "point3_title": "Título del punto 3",
  "point3_content": "Desarrollo completo del punto 3",
  "conclusion": "Texto de conclusión completo",
  "application": "Lista de aplicaciones prácticas"
}`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 8192,
      system: MASTER_PROMPT,
      messages: [
        {
          role: "user",
          content: promptContent,
        },
      ],
    });

    const responseText = message.content[0].type === "text" ? message.content[0].text : "";

    let sermonData;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        sermonData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      return new Response(
        JSON.stringify({
          error: "Error al procesar el sermón. Por favor intenta de nuevo.",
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

    const structuredSermon = {
      title: sermonData.title || `Sermón sobre: ${topic}`,
      bibleText: sermonData.bibleText || "",
      introduction: sermonData.introduction || "",
      points: [
        {
          title: sermonData.point1_title || "Primer Punto",
          content: sermonData.point1_content || "",
        },
        {
          title: sermonData.point2_title || "Segundo Punto",
          content: sermonData.point2_content || "",
        },
        {
          title: sermonData.point3_title || "Tercer Punto",
          content: sermonData.point3_content || "",
        },
      ],
      conclusion: sermonData.conclusion || "",
      application: sermonData.application || "",
    };

    return new Response(
      JSON.stringify(structuredSermon),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error in generate-sermon function:", error);

    const errorMessage = error instanceof Error ? error.message : "Error desconocido";

    return new Response(
      JSON.stringify({
        error: "Error al generar el sermón. Por favor intenta de nuevo.",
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
