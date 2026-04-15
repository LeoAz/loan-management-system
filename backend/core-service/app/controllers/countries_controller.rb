class CountriesController < ApplicationController
  def index
    countries = Country.all
    
    render json: {
      data: countries.map do |country|
        {
          id: country.id.to_s,
          type: 'country',
          attributes: {
            name: country.name,
            code: country.code
          }
        }
      end
    }
  end
end
