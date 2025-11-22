exports.up = function(knex) {
  return knex.schema.createTable('spreadsheets', (t) => {
    t.string('spreadsheet_id').primary();
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('spreadsheets');
};
