import cron from "cron";
import { fetchAndStore } from "#services/fetchTariffs.js";
import { syncAllSheets } from "#services/sheetsSync.js";
import env from "#config/env/env.js";

export function startScheduler() {
  const fetchCron = env.FETCH_CRON || "0 * * * *";
  const syncCron = env.SYNC_CRON || "0 * * * *";

  const fetchJob = new cron.CronJob(
    fetchCron,
    async () => {
      try {
        await fetchAndStore();
      } catch (e) {
        console.error("Ошибка при fetchAndStore:", e);
      }
    },
    null,
    true
  );

  const syncJob = new cron.CronJob(
    syncCron,
    async () => {
      try {
        await syncAllSheets();
      } catch (e) {
        console.error("Ошибка при syncAllSheets:", e);
      }
    },
    null,
    true
  );

  console.log("Scheduler запущен для fetch и sync cron-задач");
}
