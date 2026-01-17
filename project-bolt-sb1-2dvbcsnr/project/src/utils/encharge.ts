import { supabase } from '../lib/supabase';

export const sendEnchargeEvent = async (
  eventName: string,
  userEmail: string,
  properties?: Record<string, any>
) => {
  try {
    const { error } = await supabase.functions.invoke('send-encharge-event', {
      body: { eventName, userEmail, properties }
    });

    if (error) {
      console.error('Encharge event error:', error);
    } else {
      console.log(`Encharge event sent: ${eventName}`);
    }
  } catch (error) {
    console.error('Encharge event error:', error);
  }
};
