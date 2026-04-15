class MakeUserMultiCountry < ActiveRecord::Migration[8.1]
  def change
    # 1. Création de la table de jointure pour le multi-pays
    create_table :user_countries, id: :uuid do |t|
      t.references :user, null: false, type: :uuid, foreign_key: true
      t.references :country, null: false, type: :uuid, foreign_key: true
      t.timestamps
    end

    # 2. Ajout d'un index unique pour éviter les doublons (un user ne peut pas être lié deux fois au même pays)
    add_index :user_countries, [:user_id, :country_id], unique: true

    # 3. Suppression de la colonne country_id de la table users
    # On retire d'abord la clé étrangère si elle existe pour éviter les erreurs de contrainte
    remove_foreign_key :users, :countries if foreign_key_exists?(:users, :countries)
    remove_column :users, :country_id, :uuid
  end
end