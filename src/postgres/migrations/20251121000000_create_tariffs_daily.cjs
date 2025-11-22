exports.up = function(knex) {
  return knex.schema.createTable('tariffs_daily', (t) => {
    t.increments('id').primary();
    t.string('box_id').notNullable();
    t.jsonb('tariff_json').notNullable();
    t.decimal('coef', 18, 8).notNullable().defaultTo(0);
    t.date('valid_date').notNullable();
    t.timestamp('updated_at').defaultTo(knex.fn.now());
    t.unique(['box_id', 'valid_date']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('tariffs_daily');
};
