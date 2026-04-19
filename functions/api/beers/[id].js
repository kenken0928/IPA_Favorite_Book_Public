// file: functions/api/beers/[id].js
import { json, notFound, serverError } from '../../_lib/http.js';
import { getBeerById } from '../../_lib/db.js';

export async function onRequestGet(context) {
  try {
    const id = context.params.id;
    const item = await getBeerById(context.env.D1_DATABASE, id, false);

    if (!item) {
      return notFound('IPA が見つかりません。');
    }

    return json({ item });
  } catch (error) {
    return serverError(error);
  }
}
