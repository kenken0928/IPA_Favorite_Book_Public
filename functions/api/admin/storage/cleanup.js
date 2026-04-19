// file: functions/api/admin/storage/cleanup.js
import { badRequest, json, serverError, unauthorized, requireAdmin } from '../../../_lib/http.js';

async function listAllObjects(bucket) {
  const objects = [];
  let cursor = undefined;

  while (true) {
    const result = await bucket.list({
      cursor,
      limit: 1000
    });

    for (const object of result.objects || []) {
      objects.push(object);
    }

    if (!result.truncated) {
      break;
    }

    cursor = result.cursor;
  }

  return objects;
}

export async function onRequestPost(context) {
  try {
    try {
      requireAdmin(context.request, context.env);
    } catch (error) {
      return unauthorized(error.message);
    }

    if (!context.env.R2_BUCKET) {
      return badRequest('R2_BUCKET が設定されていません。');
    }

    const url = new URL(context.request.url);
    const execute = url.searchParams.get('execute') === '1';

    const dbRows = await context.env.D1_DATABASE.prepare(`
      SELECT thumb_key, main_key
      FROM beers
    `).all();

    const usedKeys = new Set();
    for (const row of dbRows.results || []) {
      if (row?.thumb_key) usedKeys.add(String(row.thumb_key));
      if (row?.main_key) usedKeys.add(String(row.main_key));
    }

    const objects = await listAllObjects(context.env.R2_BUCKET);

    const orphanObjects = objects.filter((object) => !usedKeys.has(String(object.key)));
    const orphanKeys = orphanObjects.map((object) => object.key);
    const orphanBytes = orphanObjects.reduce((sum, object) => sum + Number(object.size || 0), 0);

    if (!execute) {
      return json({
        ok: true,
        dryRun: true,
        summary: {
          totalObjects: objects.length,
          usedObjectCount: usedKeys.size,
          orphanObjectCount: orphanKeys.length,
          orphanBytes
        },
        orphanKeys
      });
    }

    await Promise.all(
      orphanKeys.map((key) => context.env.R2_BUCKET.delete(key))
    );

    return json({
      ok: true,
      dryRun: false,
      deletedCount: orphanKeys.length,
      deletedBytes: orphanBytes,
      deletedKeys: orphanKeys
    });
  } catch (error) {
    return serverError(error);
  }
}
