# app/controllers/users/sessions_controller.rb
class Users::SessionsController < Devise::SessionsController
  respond_to :json

  def create
    self.resource = warden.authenticate!(auth_options)
    sign_in(resource_name, resource)
    yield resource if block_given?
    respond_with(resource)
  end

  # POST /api/auth/refresh
  def refresh
    if user_signed_in?
      render json: {
        message: "Token rafraîchi avec succès.",
        user: UserSerializer.new(current_user).serializable_hash[:data][:attributes]
      }, status: :ok
    else
      render json: { error: "Session invalide" }, status: :unauthorized
    end
  end

  private


  def sign_in_params
    params.require(:user).permit(:login, :password, :country_code)
  end

  # Réponse après connexion réussie
  def respond_with(resource, _opts = {})
    user_attributes = UserSerializer.new(resource).serializable_hash[:data][:attributes]
    user_attributes[:active_country] = resource.selected_country_code || resource.countries.first&.code

    render json: {
      status: { code: 200, message: "Connecté avec succès." },
      data: user_attributes
    }, status: :ok
  end

  # Réponse après déconnexion
  def respond_to_on_destroy
    if current_user
      render json: { status: 200, message: "Déconnexion réussie." }, status: :ok
    else
      render json: { status: 401, message: "Aucune session active." }, status: :unauthorized
    end
  end
end