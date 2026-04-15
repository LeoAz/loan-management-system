class CreateEventLogs < ActiveRecord::Migration[8.1]
  def change
    create_table :event_logs do |t|
      t.string :event_type
      t.jsonb :payload
      t.jsonb :metadata

      t.timestamps
    end
    add_index :event_logs, :event_type
    add_index :event_logs, :payload, using: :gin
  end
end