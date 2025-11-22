import knex from "#postgres/knex.js";
import { startScheduler } from "#utils/scheduler.js";
import { fetchAndStore } from "#services/fetchTariffs.js";
import { syncAllSheets } from "#services/sheetsSync.js";

async function migrateAndSeed() {
  await knex.migrate.latest({ directory: "./src/postgres/migrations" });

  await knex("spreadsheets")
    .insert([
      { spreadsheet_id: "SHEET_ID_1" },
      { spreadsheet_id: "SHEET_ID_2" },
      { spreadsheet_id: "SHEET_ID_3" },
    ])
    .onConflict(["spreadsheet_id"])
    .ignore();
}

async function main() {
  try {
    await migrateAndSeed();

    await fetchAndStore();

    await syncAllSheets();

    startScheduler();

    console.log(
      "Приложение запущено, данные в Google Sheets обновлены, scheduler активен"
    );
  } catch (err) {
    console.error("Ошибка при старте приложения:", err);
    process.exit(1);
  }
}

main();
