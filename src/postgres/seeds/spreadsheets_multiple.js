exports.seed = async function (knex) {
  const spreadsheets = [
    { spreadsheet_id: "SHEET_ID_1" },
    { spreadsheet_id: "SHEET_ID_2" },
    { spreadsheet_id: "SHEET_ID_3" },
  ];

  for (const s of spreadsheets) {
    await knex("spreadsheets")
      .insert(s)
      .onConflict(["spreadsheet_id"])
      .ignore();
  }
};
