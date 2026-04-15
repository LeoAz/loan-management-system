module Admin
  class CountriesController < ApplicationController
    before_action :authenticate_user!
    load_and_authorize_resource

    # GET /api/admin/countries
    def index
      collection = @countries
      collection = collection.where("name ILIKE ? OR code ILIKE ?", "%#{params[:query]}%", "%#{params[:query]}%") if params[:query].present?
      collection = collection.order(created_at: :desc)

      @countries_paginated = collection.page(params[:page] || 1).per(params[:per_page] || 20)
      render json: CountrySerializer.new(@countries_paginated, meta: pagination_meta(@countries_paginated)).serializable_hash
    end

    # POST /api/admin/countries
    def create
      if @country.save
        render json: CountrySerializer.new(@country).serializable_hash, status: :created
      else
        render json: { errors: @country.errors.full_messages }, status: :unprocessable_entity
      end
    end

    # PATCH /api/admin/countries/:id
    def update
      if @country.update(country_params)
        render json: CountrySerializer.new(@country).serializable_hash
      else
        render json: { errors: @country.errors.full_messages }, status: :unprocessable_entity
      end
    end

    # DELETE /api/admin/countries/:id
    def destroy
      if @country.destroy
        render json: { message: "Pays supprimé avec succès" }
      else
        render json: { errors: @country.errors.full_messages }, status: :unprocessable_entity
      end
    end

    private

    def country_params
      params.require(:country).permit(:name, :code)
    end

    def pagination_meta(object)
      {
        current_page: object.current_page,
        next_page: object.next_page,
        prev_page: object.prev_page,
        total_pages: object.total_pages,
        total_count: object.total_count
      }
    end
  end
end
