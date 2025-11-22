import axios from "axios";
import knex from "#postgres/knex.js";
import env from "#config/env/env.js";

const TOKEN = env.WB_API_TOKEN ?? process.env.WB_API_TOKEN ?? "";
const REQUEST_DELAY_MS = Number(process.env.REQUEST_DELAY_MS ?? 1200);

function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

function normalizeItems(respData: any): any[] {
  if (!respData) return [];
  if (Array.isArray(respData?.response?.data?.warehouseList)) {
    return respData.response.data.warehouseList;
  }
  if (Array.isArray(respData)) return respData;
  if (Array.isArray(respData?.report)) return respData.report;
  if (Array.isArray(respData?.response?.data)) return respData.response.data;
  if (Array.isArray(respData?.data)) return respData.data;
  return [];
}

export async function fetchAndStore(): Promise<void> {
  if (!TOKEN) {
    console.warn("WB_API_TOKEN not provided — fetch пропущен");
    return;
  }

  const tableExists = await knex.schema.hasTable("tariffs_daily");
  if (!tableExists) {
    console.log("[WB] Таблица tariffs_daily ещё не создана, пропуск fetch");
    return;
  }

  // Сегодняшняя дата
  const today = new Date().toISOString().slice(0, 10);

  const url = `https://common-api.wildberries.ru/api/v1/tariffs/box?date=${today}`;

  try {
    const resp = await axios.get(url, {
      headers: { Authorization: `Bearer ${TOKEN}` },
      validateStatus: null,
    });

    console.log(`[WB] Дата: ${today}, HTTP: ${resp.status}`);

    if (resp.status === 200) {
      const items = normalizeItems(resp.data);
      console.log(`[WB] Обработано записей для ${today}: ${items.length}`);

      if (items.length > 0) {
        await saveItems(items, today);
        console.log(
          `[DB] Сохранено/обновлено ${items.length} записей для ${today}`
        );
      }
    } else {
      console.warn(`[WB] HTTP ${resp.status} для даты ${today}`);
    }
  } catch (err: any) {
    console.error(`[WB] Ошибка запроса для ${today}:`, err?.message ?? err);
  }

  await sleep(REQUEST_DELAY_MS);
}

async function saveItems(items: any[], date: string) {
  const trx = await knex.transaction();
  try {
    for (const it of items) {
      const boxId = `${it.warehouseName ?? "unknown"}_${
        it.geoName ?? "unknown"
      }`;

      const coefStorage =
        Number((it.boxStorageCoefExpr ?? "0").toString().replace(",", ".")) ||
        0;
      const coefDelivery =
        Number((it.boxDeliveryCoefExpr ?? "0").toString().replace(",", ".")) ||
        0;
      const coefMarketplace =
        Number(
          (it.boxDeliveryMarketplaceCoefExpr ?? "0")
            .toString()
            .replace(",", ".")
        ) || 0;

      const coef = Math.max(coefStorage, coefDelivery, coefMarketplace);

      await trx.raw(
        `
        INSERT INTO tariffs_daily (box_id, tariff_json, coef, valid_date)
        VALUES (?, ?::jsonb, ?, ?::date)
        ON CONFLICT (box_id, valid_date) DO UPDATE SET
          tariff_json = EXCLUDED.tariff_json,
          coef = EXCLUDED.coef,
          updated_at = now()
      `,
        [boxId, JSON.stringify(it), coef, date]
      );
    }
    await trx.commit();
  } catch (err) {
    await trx.rollback();
    console.error("[DB] Ошибка вставки/обновления тарифов:", err);
    throw err;
  }
}
