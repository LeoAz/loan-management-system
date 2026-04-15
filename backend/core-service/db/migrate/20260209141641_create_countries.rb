# backend/core-service/db/migrate/XXXXXXXX_create_countries.rb
class CreateCountries < ActiveRecord::Migration[8.1]
  def change
    create_table :countries, id: :uuid do |t|
      t.string :name, null: false
      t.string :code, null: false
      t.uuid   :external_id
      t.datetime :discarded_at

      t.timestamps
    end
    
    add_index :countries, :code, unique: true
    add_index :countries, :external_id
    add_index :countries, :discarded_at
  end
end