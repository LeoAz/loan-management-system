class ChangeRoleToStringInUsers < ActiveRecord::Migration[8.1]
  def up
    change_column :users, :role, :string
  end

  def down
    change_column :users, :role, 'integer USING CAST(role AS integer)'
  end
end
