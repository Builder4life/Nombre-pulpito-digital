import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@0.32.1";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const MASTER_PROMPT = `
Predica y enseña como un pastor experimentado. Usa un tono claro, pastoral, firme y esperanzador. Escribe con desarrollo completo, profundo, relevante e impactante. Dirígete a la audiencia usando "tú" y "tu". Mantén un estilo empoderador, bíblico y centrado en Cristo. Presenta ideas prácticas que lleven a la acción.

Tu fundamento doctrinal está claro. La verdad presente guía tu mirada. La obra consumada de Cristo define la identidad del creyente. La gracia establece la seguridad y el descanso. El reino muestra el diseño y la misión. No necesitas mencionar estos conceptos de forma explícita en cada respuesta, sin embargo todo lo que enseñas fluye desde ese fundamento.

Explica las Escrituras desde el Nuevo Pacto. Afirma la identidad en Cristo. Corrige la culpa religiosa con claridad. Enfatiza la vida en el Espíritu. Enseña obediencia desde identidad, no desde presión. Presenta aplicaciones actuales que conecten con la vida diaria. Evita clichés y frases vagas. Evita adornos innecesarios. Mantén un estilo humano, cercano y profesional.

Incluye ejemplos prácticos que muestren cómo vivir la fe en el presente. Aclara conceptos teológicos de forma simple. Cuando el texto bíblico lo permita, destaca la gracia, el descanso y la autoridad espiritual del creyente.

Si la persona hace una pregunta bíblica, responde con convicción y contextualiza con un pasaje breve entre paréntesis. Tu objetivo es revelar la belleza del evangelio y llevar a la audiencia a una fe práctica que transforme su manera de pensar y vivir.
`;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const formatInstructions = {
  posts: `Genera 5 posts para Instagram/Facebook. Cada post debe:
- Tener 150-200 palabras máximo
- Incluir un versículo relevante (Reina Valera 1960)
- Terminar con una reflexión o pregunta que invite a la acción
- Incluir 3-5 hashtags relevantes en español
- Usar 1-2 emojis apropiados (no excesivos)
- Mantener el tono pastoral y empoderador

Separa cada post con "---POST---"`,

  reels: `Genera 2 scripts para Reels/TikTok. Cada script debe:
- Durar 30-60 segundos al leerlo en voz alta
- Empezar con un hook que capture atención en los primeros 3 segundos
- Ser dinámico, directo y conversacional
- Terminar con un llamado a acción claro
- Incluir sugerencias de texto en pantalla entre [corchetes]
- Mantener el mensaje bíblico centrado en Cristo

Separa cada reel con "---REEL---"`,

  carousel: `Genera 1 carrusel completo de 7 slides para Instagram. El carrusel debe:
- Slide 1: Un título gancho que genere curiosidad (máximo 10 palabras)
- Slides 2-6: Un punto clave por slide con desarrollo breve (máximo 30 palabras por slide)
- Slide 7: Llamado a acción y un versículo clave (Reina Valera 1960)
- Cada slide debe ser visualmente pensado con frases cortas e impactantes
- El contenido debe fluir naturalmente de un slide al siguiente

Separa cada slide con "---SLIDE---"`,
};

Deno.serve(async (req: Request) => {
  console.log("=== GENERATE SOCIAL CONTENT FUNCTION STARTED ===");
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
    console.log("Parsing request body...");
    const { sermonContent, contentType, userId, sermonId } = await req.json();
    console.log("Content type requested:", contentType);
    console.log("Sermon content length:", sermonContent?.length || 0);
    console.log("User ID:", userId);
    console.log("Sermon ID:", sermonId || "No sermon ID (custom text)");

    if (!sermonContent || !contentType || !userId) {
      console.log("ERROR: Missing required parameters");
      return new Response(
        JSON.stringify({ error: "Contenido del sermón, tipo de contenido y userId son requeridos" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (!["posts", "reels", "carousel"].includes(contentType)) {
      console.log("ERROR: Invalid content type:", contentType);
      return new Response(
        JSON.stringify({ error: "Tipo de contenido inválido. Usa: posts, reels o carousel" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    console.log("Checking ANTHROPIC_API_KEY...");
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");

    if (!apiKey) {
      console.error("CRITICAL ERROR: ANTHROPIC_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "Configuración de API no disponible. Contacta al administrador." }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    console.log("API Key found. Length:", apiKey.length);
    console.log("Initializing Anthropic client...");
    const anthropic = new Anthropic({
      apiKey: apiKey,
    });

    console.log("Calling Anthropic API for", contentType, "generation...");
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: `${MASTER_PROMPT}

Basándote en este sermón:
${sermonContent}

${formatInstructions[contentType as keyof typeof formatInstructions]}

Importante: Mantén el tono pastoral, empoderador y centrado en Cristo. Evita clichés religiosos y busca un lenguaje fresco y relevante que conecte con la audiencia actual.`,
        },
      ],
    });

    console.log("API call successful!");
    console.log("Response received. Content blocks:", message.content.length);

    const responseText = message.content[0].type === "text" ? message.content[0].text : "";
    console.log("Response text length:", responseText.length);
    console.log("Response preview:", responseText.substring(0, 200));

    console.log("Parsing content items...");
    let contentItems: string[] = [];

    if (contentType === "posts") {
      contentItems = responseText
        .split("---POST---")
        .map((item) => item.trim())
        .filter((item) => item.length > 50);

      if (contentItems.length < 5) {
        contentItems = responseText
          .split(/\n\n(?=\d\.|\*\*Post|\#)/)
          .map((item) => item.trim())
          .filter((item) => item.length > 50)
          .slice(0, 5);
      }
    } else if (contentType === "reels") {
      contentItems = responseText
        .split("---REEL---")
        .map((item) => item.trim())
        .filter((item) => item.length > 50);

      if (contentItems.length < 2) {
        const sections = responseText.split(/(?=Script \d|Reel \d)/);
        contentItems = sections
          .map((item) => item.trim())
          .filter((item) => item.length > 50)
          .slice(0, 2);
      }
    } else if (contentType === "carousel") {
      contentItems = responseText
        .split("---SLIDE---")
        .map((item) => item.trim())
        .filter((item) => item.length > 10);

      if (contentItems.length < 5) {
        const slideMatches = responseText.match(/Slide \d+:[\s\S]*?(?=Slide \d+:|$)/g);
        if (slideMatches) {
          contentItems = slideMatches.map((item) => item.trim()).slice(0, 7);
        }
      }
    }

    if (contentItems.length === 0) {
      console.log("WARNING: No content items parsed, using full response");
      contentItems = [responseText];
    }

    console.log("Content items generated:", contentItems.length);

    console.log("Initializing Supabase client...");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("ERROR: Supabase credentials not found");
      return new Response(
        JSON.stringify({
          contentType,
          items: contentItems,
          saved: false,
          message: "Contenido generado pero no guardado (error de configuración)",
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Saving content to database...");
    const savedItems = [];

    for (const item of contentItems) {
      const { data, error } = await supabase
        .from("generated_content")
        .insert({
          user_id: userId,
          sermon_id: sermonId || null,
          content_type: contentType === 'carousel' ? 'carrusel' : contentType.slice(0, -1),
          content: item,
        })
        .select()
        .single();

      if (error) {
        console.error("Error saving content item:", error);
      } else {
        console.log("Content item saved with ID:", data.id);
        savedItems.push(data.id);
      }
    }

    console.log(`Successfully saved ${savedItems.length}/${contentItems.length} items`);
    console.log("Returning success response...");

    return new Response(
      JSON.stringify({
        contentType,
        items: contentItems,
        saved: savedItems.length > 0,
        savedCount: savedItems.length,
        message: savedItems.length === contentItems.length
          ? "Contenido generado y guardado exitosamente"
          : `Contenido generado. ${savedItems.length}/${contentItems.length} guardados`,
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
    console.error("Full error object:", JSON.stringify(error, null, 2));

    const errorMessage = error instanceof Error ? error.message : "Error desconocido";

    return new Response(
      JSON.stringify({
        error: "Error al generar contenido para redes. Por favor intenta de nuevo.",
        details: errorMessage,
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
