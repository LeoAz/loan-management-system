class AddUniqueIndexesForIdempotency < ActiveRecord::Migration[8.0]
  def change
    # Empêcher les doublons de liaisons utilisateur-pays
    add_index :user_countries, [:user_id, :country_id], unique: true, if_not_exists: true, name: 'index_user_countries_on_user_and_country_unique'

    # Garantir l'unicité des codes pays
    add_index :countries, :code, unique: true, if_not_exists: true
  end
end
