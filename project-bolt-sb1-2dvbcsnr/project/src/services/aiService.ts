import { supabase } from '../lib/supabase';

export type SermonContent = {
  title: string;
  bibleText: string;
  introduction: string;
  points: Array<{
    title: string;
    content: string;
  }>;
  conclusion: string;
  application: string;
};

export type ContentType = 'posts' | 'reels' | 'carousel';

export type SocialContent = {
  contentType: ContentType;
  items: string[];
};

export type BibleAnalysis = {
  textoBiblico: string;
  contextoHistorico: {
    autor: string;
    audiencia: string;
    fecha: string;
    situacion: string;
    proposito: string;
  };
  palabrasClave: Array<{
    original: string;
    transliteracion: string;
    significado: string;
  }>;
  desdeNuevoPacto: string;
  erroresComunes: string[];
  comoNOpredicar: string[];
  perspectivasNoAlineadas: string;
  referenciasCruzadas: string[];
  comoSIpredicar: string[];
};

export type SermonPreview = {
  title: string;
  bible_reference: string;
  brief_description: string;
};

export type SeriesPreview = {
  series_title: string;
  series_description: string;
  sermons: SermonPreview[];
};

export type SeriesPreviewResponse = {
  success: boolean;
  preview: SeriesPreview;
  usage: {
    plan: string;
    monthly_series_count: number;
    limit: number | null;
  };
};

export type GeneratedSermon = {
  title: string;
  main_text_reference: string;
  main_text: string;
  historical_context: string;
  points: Array<{
    title: string;
    content: string;
  }>;
  new_covenant_truths: string;
  application: string;
  conclusion: string;
};

export type GeneratedSeries = {
  series_title: string;
  series_description: string;
  sermons: GeneratedSermon[];
};

export type SeriesGenerationResponse = {
  success: boolean;
  series: GeneratedSeries;
  usage: {
    plan: string;
    monthly_series_count: number;
    limit: number | null;
  };
};

export type SavedSeries = {
  id: string;
  title: string;
  description: string;
  category?: string;
  subtopic?: string;
  sermon_count: number;
  created_at: string;
};

export type PhrasesResponse = {
  phrases: string[];
  sermon_title: string;
};

export async function generateSermon(topic: string): Promise<SermonContent> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      console.error('Session error:', sessionError);
      throw new Error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    }

    console.log('=== Frontend: Calling generate-sermon ===');
    console.log('User ID:', session.user.id);
    console.log('Token exists:', !!session.access_token);
    console.log('Token length:', session.access_token?.length);
    console.log('Token preview:', session.access_token?.substring(0, 20) + '...');

    const { data, error } = await supabase.functions.invoke('generate-sermon', {
      body: { topic },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    console.log('=== Response received ===');
    console.log('Data:', data);
    console.log('Error:', error);

    if (error) {
      console.error('Error calling generate-sermon function:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));

      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        throw new Error('Error de autenticación. Por favor cierra sesión y vuelve a iniciar sesión.');
      }

      if (error.message) {
        throw new Error(`Error: ${error.message}`);
      }
      throw new Error('Error al generar el sermón. Por favor intenta de nuevo.');
    }

    if (!data) {
      throw new Error('No se recibió respuesta del servidor');
    }

    if (data.error) {
      throw new Error(data.error + (data.details ? `: ${data.details}` : ''));
    }

    return data as SermonContent;
  } catch (error) {
    console.error('Error generating sermon:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al conectar con el servicio de generación. Por favor intenta de nuevo.');
  }
}

export async function generateSocialContent(
  sermonContent: string,
  contentType: ContentType,
  sermonId?: string
): Promise<{ items: string[]; saved: boolean; message?: string }> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    }

    console.log('Calling generate-social-content with authenticated user:', session.user.id);
    console.log('Content type:', contentType);
    console.log('Sermon ID:', sermonId || 'No sermon ID');

    const { data, error } = await supabase.functions.invoke('generate-social-content', {
      body: {
        sermonContent,
        contentType,
        userId: session.user.id,
        sermonId: sermonId || null,
      },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) {
      console.error('Error calling generate-social-content function:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));

      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        throw new Error('Error de autenticación. Por favor cierra sesión y vuelve a iniciar sesión.');
      }

      if (error.message) {
        throw new Error(`Error: ${error.message}`);
      }
      throw new Error(`Error al generar contenido para ${contentType}. Por favor intenta de nuevo.`);
    }

    if (!data) {
      throw new Error('No se recibió respuesta del servidor');
    }

    if (data.error) {
      throw new Error(data.error + (data.details ? `: ${data.details}` : ''));
    }

    return {
      items: data.items || [],
      saved: data.saved || false,
      message: data.message,
    };
  } catch (error) {
    console.error('Error generating social content:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al conectar con el servicio de generación. Por favor intenta de nuevo.');
  }
}

export function sermonToText(sermon: {
  title: string;
  introduction: string;
  points: Array<{ title: string; content: string }>;
  conclusion: string;
  application: string;
}): string {
  return `
Título: ${sermon.title}

Introducción:
${sermon.introduction}

${sermon.points.map((point, index) => `
Punto ${index + 1}: ${point.title}
${point.content}
`).join('\n')}

Conclusión:
${sermon.conclusion}

Aplicación Práctica:
${sermon.application}
  `.trim();
}

export async function generateBiblicalExegesis(bibleReference: string): Promise<BibleAnalysis> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    }

    console.log('Calling generate-exegesis with authenticated user:', session.user.id);
    console.log('Bible reference:', bibleReference);

    const { data, error } = await supabase.functions.invoke('generate-exegesis', {
      body: { bibleReference },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) {
      console.error('Error calling generate-exegesis function:', error);

      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        throw new Error('Error de autenticación. Por favor cierra sesión y vuelve a iniciar sesión.');
      }

      if (error.message) {
        throw new Error(`Error: ${error.message}`);
      }
      throw new Error('Error al generar el análisis bíblico. Por favor intenta de nuevo.');
    }

    if (!data) {
      throw new Error('No se recibió respuesta del servidor');
    }

    if (data.error) {
      throw new Error(data.error + (data.details ? `: ${data.details}` : ''));
    }

    return data.analysis as BibleAnalysis;
  } catch (error) {
    console.error('Error generating biblical exegesis:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al conectar con el servicio de análisis. Por favor intenta de nuevo.');
  }
}

export async function generateSeriesPreview(
  topic: string,
  sermonCount: number,
  category?: string,
  subtopic?: string
): Promise<SeriesPreviewResponse> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    }

    console.log('Calling generate-series with authenticated user:', session.user.id);
    console.log('Topic:', topic);
    console.log('Sermon count:', sermonCount);
    console.log('Category:', category);
    console.log('Subtopic:', subtopic);

    const { data, error } = await supabase.functions.invoke('generate-series', {
      body: {
        topic,
        sermonCount,
        category,
        subtopic,
      },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) {
      console.error('Error calling generate-series function:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));

      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        throw new Error('Error de autenticación. Por favor cierra sesión y vuelve a iniciar sesión.');
      }

      if (error.message?.includes('403')) {
        throw new Error('Has alcanzado el límite mensual de series. Mejora tu plan para continuar.');
      }

      if (error.message) {
        throw new Error(`Error: ${error.message}`);
      }
      throw new Error('Error al generar la serie. Por favor intenta de nuevo.');
    }

    if (!data) {
      throw new Error('No se recibió respuesta del servidor');
    }

    if (data.error) {
      throw new Error(data.error + (data.details ? `: ${data.details}` : ''));
    }

    return data as SeriesPreviewResponse;
  } catch (error) {
    console.error('Error generating sermon series preview:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al conectar con el servicio de generación. Por favor intenta de nuevo.');
  }
}

export async function generateIndividualSermon(
  sermonPreview: SermonPreview,
  seriesContext: {
    series_title: string;
    series_description: string;
    sermon_position: number;
    total_sermons: number;
  }
): Promise<GeneratedSermon> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    }

    console.log('Calling generate-sermon with series context');
    console.log('Sermon title:', sermonPreview.title);
    console.log('Series:', seriesContext.series_title);

    const { data, error } = await supabase.functions.invoke('generate-sermon', {
      body: {
        topic: sermonPreview.title,
        bibleReference: sermonPreview.bible_reference,
        briefDescription: sermonPreview.brief_description,
        seriesContext,
      },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) {
      console.error('Error calling generate-sermon function:', error);

      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        throw new Error('Error de autenticación. Por favor cierra sesión y vuelve a iniciar sesión.');
      }

      if (error.message) {
        throw new Error(`Error: ${error.message}`);
      }
      throw new Error('Error al generar la predicación. Por favor intenta de nuevo.');
    }

    if (!data) {
      throw new Error('No se recibió respuesta del servidor');
    }

    if (data.error) {
      throw new Error(data.error + (data.details ? `: ${data.details}` : ''));
    }

    const sermon: GeneratedSermon = {
      title: data.title || sermonPreview.title,
      main_text_reference: sermonPreview.bible_reference,
      main_text: data.bibleText || '',
      historical_context: '',
      points: data.points || [],
      new_covenant_truths: '',
      application: data.application || '',
      conclusion: data.conclusion || '',
    };

    return sermon;
  } catch (error) {
    console.error('Error generating individual sermon:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al conectar con el servicio de generación. Por favor intenta de nuevo.');
  }
}

export async function saveGeneratedSeries(
  series: GeneratedSeries,
  category?: string,
  subtopic?: string,
  yearPlanId?: string
): Promise<SavedSeries> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    }

    const { data: seriesData, error: seriesError } = await supabase
      .from('sermon_series')
      .insert({
        user_id: session.user.id,
        title: series.series_title,
        description: series.series_description,
        category: category || null,
        subtopic: subtopic || null,
        sermon_count: series.sermons.length,
      })
      .select()
      .single();

    if (seriesError || !seriesData) {
      console.error('Error saving series:', seriesError);
      throw new Error('Error al guardar la serie. Por favor intenta de nuevo.');
    }

    const seriesItems = series.sermons.map((sermon, index) => ({
      series_id: seriesData.id,
      order_number: index + 1,
      title: sermon.title,
      bible_text: sermon.main_text,
      content: {
        bibleTextReference: sermon.main_text_reference,
        historicalContext: sermon.historical_context,
        points: sermon.points,
        newCovenantTruths: sermon.new_covenant_truths,
        application: sermon.application,
        conclusion: sermon.conclusion,
      },
    }));

    const { error: itemsError } = await supabase
      .from('sermon_series_items')
      .insert(seriesItems);

    if (itemsError) {
      console.error('Error saving series items:', itemsError);
      throw new Error('Error al guardar las predicaciones de la serie. Por favor intenta de nuevo.');
    }

    if (yearPlanId) {
      const { error: planError } = await supabase
        .from('preaching_year_plan')
        .update({
          series_id: seriesData.id,
          status: 'planificado',
        })
        .eq('id', yearPlanId);

      if (planError) {
        console.error('Error updating year plan:', planError);
      }
    }

    return {
      id: seriesData.id,
      title: seriesData.title,
      description: seriesData.description,
      category: seriesData.category,
      subtopic: seriesData.subtopic,
      sermon_count: seriesData.sermon_count,
      created_at: seriesData.created_at,
    };
  } catch (error) {
    console.error('Error saving sermon series:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al guardar la serie. Por favor intenta de nuevo.');
  }
}

export async function saveIndividualSermon(
  sermon: GeneratedSermon,
  seriesTitle: string
): Promise<string> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    }

    const { data: sermonData, error: sermonError } = await supabase
      .from('sermons')
      .insert({
        user_id: session.user.id,
        title: sermon.title,
        theme: seriesTitle,
        content: {
          bibleText: sermon.main_text,
          bibleTextReference: sermon.main_text_reference,
          historicalContext: sermon.historical_context,
          points: sermon.points,
          newCovenantTruths: sermon.new_covenant_truths,
          application: sermon.application,
          conclusion: sermon.conclusion,
        },
        status: 'draft',
      })
      .select()
      .single();

    if (sermonError || !sermonData) {
      console.error('Error saving individual sermon:', sermonError);
      throw new Error('Error al guardar la predicación. Por favor intenta de nuevo.');
    }

    return sermonData.id;
  } catch (error) {
    console.error('Error saving individual sermon:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al guardar la predicación. Por favor intenta de nuevo.');
  }
}

export async function generatePhrases(
  sermonId: string,
  sermonContent: string,
  sermonTitle: string,
  phraseCount: number
): Promise<PhrasesResponse> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    }

    console.log('Calling generate-phrases with authenticated user:', session.user.id);
    console.log('Sermon ID:', sermonId);
    console.log('Phrase count:', phraseCount);

    const { data, error } = await supabase.functions.invoke('generate-phrases', {
      body: {
        sermon_content: sermonContent,
        sermon_title: sermonTitle,
        phrase_count: phraseCount,
      },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) {
      console.error('Error calling generate-phrases function:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));

      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        throw new Error('Error de autenticación. Por favor cierra sesión y vuelve a iniciar sesión.');
      }

      if (error.message?.includes('403') || error.message?.includes('límite mensual')) {
        throw new Error('Has alcanzado el límite mensual de generación de frases. Mejora tu plan para continuar.');
      }

      if (error.message) {
        throw new Error(`Error: ${error.message}`);
      }
      throw new Error('Error al generar las frases. Por favor intenta de nuevo.');
    }

    if (!data) {
      throw new Error('No se recibió respuesta del servidor');
    }

    if (data.error) {
      if (data.upgrade_required) {
        throw new Error('Has alcanzado el límite mensual de generación de frases. Mejora tu plan para continuar.');
      }
      throw new Error(data.error + (data.details ? `: ${data.details}` : ''));
    }

    const { error: saveError } = await supabase
      .from('generated_phrases')
      .insert({
        user_id: session.user.id,
        sermon_id: sermonId,
        sermon_title: sermonTitle,
        phrases: data.phrases,
        phrase_count: data.phrases.length,
      });

    if (saveError) {
      console.error('Error saving phrases:', saveError);
    }

    return data as PhrasesResponse;
  } catch (error) {
    console.error('Error generating phrases:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al conectar con el servicio de generación. Por favor intenta de nuevo.');
  }
}
