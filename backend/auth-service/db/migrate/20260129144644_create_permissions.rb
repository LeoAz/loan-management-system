class CreatePermissions < ActiveRecord::Migration[8.1]
  def change
    create_table :permissions, id: :uuid do |t|
      t.string :name

      t.timestamps
    end
    add_index :permissions, :name, unique: true
  end
end
