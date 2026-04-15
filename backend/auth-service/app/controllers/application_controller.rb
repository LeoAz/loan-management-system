class ApplicationController < ActionController::API
  before_action :configure_permitted_parameters, if: :devise_controller?
  before_action :set_current_context

  protected

  def configure_permitted_parameters
    devise_parameter_sanitizer.permit(:sign_up, keys: %i[username first_name last_name job_title role_id])
    devise_parameter_sanitizer.permit(:account_update, keys: %i[username first_name last_name job_title])
    
    devise_parameter_sanitizer.permit(:sign_in, keys: [:country_code])
  end

  private

  def set_current_context
    return unless user_signed_in?

    payload = request.env['warden-jwt_auth.payload']
    
    Current.user = current_user
    
    if payload && payload['country_code']
      Current.country = Country.find_by(code: payload['country_code'])
    end
  end

  # Helper pour extraire les infos de pagination de Kaminari
  def pagination_meta(object)
    {
      current_page: object.current_page,
      next_page: object.next_page,
      prev_page: object.prev_page,
      total_pages: object.total_pages,
      total_count: object.total_count,
      limit_value: object.limit_value
    }
  end

  # Gestion des erreurs CanCanCan
  rescue_from CanCan::AccessDenied do |exception|
    render json: {
      error: "Accès refusé",
      message: "Vous n'avez pas les permissions nécessaires pour effectuer cette action."
    }, status: :forbidden
  end
end