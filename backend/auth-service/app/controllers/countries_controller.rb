class CountriesController < ApplicationController
  # Rendre l'endpoint public sans lever d'erreur si le callback n'existe pas
  skip_before_action :authenticate_user!, only: [:index], raise: false
  skip_authorization_check only: [:index] if respond_to?(:skip_authorization_check)

  def index
    @countries = Country.all.order(name: :asc)
    render json: {
      countries: @countries.map { |c| { id: c.id, name: c.name, code: c.code.upcase } }
    }
  end
end