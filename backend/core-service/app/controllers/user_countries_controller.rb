class UserCountriesController < ApplicationController
  before_action :ensure_admin_access!

  # POST /user_countries
  def create
    @user_country = UserCountry.new(user_country_params)

    if @user_country.save
      render json: { message: "Pays assigné avec succès" }, status: :created
    else
      render json: { errors: @user_country.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # DELETE /user_countries/:id
  # Ou DELETE /user_countries?user_id=X&country_id=Y
  def destroy
    @user_country = UserCountry.find_by!(
      user_id: params[:user_id], 
      country_id: params[:country_id]
    )
    
    @user_country.destroy
    head :no_content
  end

  private

  def user_country_params
    params.require(:user_country).permit(:user_id, :country_id)
  end

  def ensure_admin_access!
    unless current_user.super_admin? || current_user.administrator?
      render json: { error: "Accès refusé" }, status: :forbidden
    end
  end
end