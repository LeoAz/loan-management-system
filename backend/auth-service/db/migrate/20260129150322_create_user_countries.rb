class CreateUserCountries < ActiveRecord::Migration[8.1]
  def change
    create_table :user_countries, id: :uuid do |t|
      t.references :user, type: :uuid, null: false, foreign_key: true
      t.references :country, type: :uuid, null: false, foreign_key: true

      t.timestamps
      t.index [ :user_id, :country_id ], unique: true, name: 'index_user_countries_on_user_and_country'
    end
  end
end