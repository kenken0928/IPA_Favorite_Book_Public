// file: functions/api/beers/index.js
import { json, serverError } from '../../_lib/http.js';

export async function onRequestGet(context) {
  try {
    const { request, env } = context;
    const url = new URL(request.url);

    const q = (url.searchParams.get('q') || '').trim();
    const style = (url.searchParams.get('style') || '').trim();
    const tag = (url.searchParams.get('tag') || '').trim();
    const minRating = Number(url.searchParams.get('minRating') || 0);
    const limit = Math.min(Number(url.searchParams.get('limit') || 50), 100);
    const sort = (url.searchParams.get('sort') || 'updated').trim();

    const conditions = ['is_public = 1'];
    const binds = [];

    if (q) {
      conditions.push('(name LIKE ? OR brewery LIKE ? OR memo LIKE ?)');
      binds.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (style) {
      conditions.push('style LIKE ?');
      binds.push(`%${style}%`);
    }
    if (tag) {
      conditions.push('aroma_tags LIKE ?');
      binds.push(`%${tag}%`);
    }
    if (minRating >= 1) {
      conditions.push('overall_rating >= ?');
      binds.push(minRating);
    }

    const orderBy = sort === 'latest'
      ? 'created_at DESC'
      : 'updated_at DESC, created_at DESC';

    const sql = `
      SELECT *
      FROM beers
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy}
      LIMIT ?
    `;

    const items = await env.D1_DATABASE
      .prepare(sql)
      .bind(...binds, limit)
      .all();

    const publicCountRow = await env.D1_DATABASE
      .prepare('SELECT COUNT(*) AS count FROM beers WHERE is_public = 1')
      .first();

    const gachaCountRow = await env.D1_DATABASE
      .prepare('SELECT COUNT(*) AS count FROM beers WHERE is_public = 1 AND is_gacha_enabled = 1')
      .first();

    const latestRow = await env.D1_DATABASE
      .prepare('SELECT created_at FROM beers WHERE is_public = 1 ORDER BY created_at DESC LIMIT 1')
      .first();

    return json({
      items: items.results || [],
      meta: {
        publicCount: publicCountRow?.count ?? 0,
        gachaCount: gachaCountRow?.count ?? 0,
        latestCreatedAt: latestRow?.created_at ?? null
      }
    });
  } catch (error) {
    return serverError(error);
  }
}
