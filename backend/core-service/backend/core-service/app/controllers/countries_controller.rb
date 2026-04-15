class CountriesController < ApplicationController
  def index
    @countries = Country.all
    render json: CountrySerializer.new(@countries).serializable_hash
  end
end
