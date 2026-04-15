class AddDetailsToUsers < ActiveRecord::Migration[8.1]
  def change
    change_table :users, bulk: true do |t|
      t.string :username
      t.string :first_name
      t.string :last_name
      t.boolean :active, default: true
    end
    
    add_index :users, :username
  end
end
