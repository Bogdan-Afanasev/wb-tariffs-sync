import { google } from "googleapis";
import knex from "#postgres/knex.js";
import env from "#config/env/env.js";

let authClient: any = null;

function getAuthClient() {
  if (authClient) return authClient;

  if (env.GOOGLE_SERVICE_ACCOUNT_FILE) {
    authClient = new google.auth.GoogleAuth({
      keyFile: env.GOOGLE_SERVICE_ACCOUNT_FILE,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
  } else if (env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    authClient = new google.auth.GoogleAuth({
      credentials: JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON),
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
  } else throw new Error("Google service account not provided");

  return authClient;
}

type TariffRow = {
  box_id: string;
  coef: number;
  tariff_json: any;
  valid_date: Date;
};

export async function syncAllSheets() {
  try {
    const auth = await getAuthClient();
    const sheetsApi = google.sheets({ version: "v4", auth });

    const spreadsheets = await knex("spreadsheets").select("spreadsheet_id");

    const today = new Date().toISOString().slice(0, 10);

    const rows: TariffRow[] = await knex("tariffs_daily")
      .select("box_id", "coef", "tariff_json", "valid_date")
      .where("valid_date", today)
      .orderBy("coef", "asc");

    if (!rows.length) return;

    for (const s of spreadsheets) {
      const sheetId = s.spreadsheet_id;

      try {
        const { data } = await sheetsApi.spreadsheets.values.get({
          spreadsheetId: sheetId,
          range: "stocks_coefs!A2:D",
        });

        const existingRows: string[][] = data.values || [];
        const existingMap = new Map(
          existingRows.map((r) => [`${r[0]}|${r[3]}`, r])
        );

        const finalValues: any[][] = rows.map((r: TariffRow) => {
          const key = `${r.box_id}|${r.valid_date.toISOString().slice(0, 10)}`;
          const existing = existingMap.get(key);
          return (
            existing ?? [
              r.box_id,
              Number(r.coef.toString().replace(",", ".")),
              JSON.stringify(r.tariff_json),
              r.valid_date.toISOString().slice(0, 10),
            ]
          );
        });

        await sheetsApi.spreadsheets.values.update({
          spreadsheetId: sheetId,
          range: "stocks_coefs!A2",
          valueInputOption: "RAW",
          requestBody: { values: finalValues },
        });

        console.log(
          `[Sheets] Updated ${sheetId}: ${finalValues.length} rows synced`
        );
      } catch (sheetErr: any) {
        console.error(
          `[Sheets] Ошибка при обновлении ${sheetId}:`,
          sheetErr.message ?? sheetErr
        );
      }
    }
  } catch (err: any) {
    console.error(`[Sheets] Общая ошибка синхронизации:`, err.message ?? err);
  }
}
