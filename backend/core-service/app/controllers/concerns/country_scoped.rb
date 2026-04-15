# app/models/concerns/country_scoped.rb
module CountryScoped
  extend ActiveSupport::Concern

  included do
    default_scope { where(country_id: Current.country&.id) if Current.country }
    before_validation :assign_current_country, on: :create
    belongs_to :country
    validates :country_id, presence: true
  end

  private

  def assign_current_country
    self.country_id ||= Current.country&.id
  end
end