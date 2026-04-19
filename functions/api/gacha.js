// file: functions/api/gacha.js
import { json, serverError } from '../_lib/http.js';

export async function onRequestGet(context) {
  try {
    const row = await context.env.D1_DATABASE.prepare(`
      SELECT *
      FROM beers
      WHERE is_public = 1
        AND is_gacha_enabled = 1
      ORDER BY RANDOM()
      LIMIT 1
    `).first();

    return json({ item: row || null });
  } catch (error) {
    return serverError(error);
  }
}
