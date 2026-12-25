import { createClient } from '@supabase/supabase-js';
import { check, info } from '../lib';
export const maxDuration = 60;

export async function POST(req) {
  try {
    const url = check((await req.json()).url);
    const data = await info(url);
    const { SUPABASE_URL: s, SUPABASE_SERVICE_KEY: k } = process.env;
    if (s && k) await createClient(s, k).from('downloads').insert({ url, title: data.title });
    return Response.json(data);
  } catch (e) {
    return Response.json({ error: e.message.slice(0, 200) }, { status: 400 });
  }
}
