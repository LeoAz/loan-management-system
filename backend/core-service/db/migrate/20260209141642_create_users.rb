class CreateUsers < ActiveRecord::Migration[8.1]
  def change
    create_table :users, id: :uuid do |t|
      t.string :external_auth_id
      t.string :email
      t.integer :role
      t.uuid :country_id
      t.datetime :discarded_at

      t.timestamps
    end
    add_index :users, :external_auth_id
    add_index :users, :email
    add_index :users, :discarded_at
  end
end
