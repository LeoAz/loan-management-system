class AddCurrencyToCountries < ActiveRecord::Migration[8.1]
  def change
    add_column :countries, :currency, :string
  end
end
