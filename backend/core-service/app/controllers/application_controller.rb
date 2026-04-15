class ApplicationController < ActionController::API
  include Pagy::Backend
  include Authenticatable
  before_action :set_current_context

  rescue_from ActiveRecord::RecordNotFound do |e|
    render json: { error: "Ressource introuvable" }, status: :not_found
  end

  def authorize_action!(action, loan_type)
    unless current_user.can_perform?(action, loan_type)
      render json: { error: "Action non autorisée pour ce type de prêt" }, status: :forbidden
      return false
    end
    true
  end

  def authorize_roles!(*roles)
    unless roles.include?(current_user.role.to_sym)
      render json: { error: "Accès non autorisé" }, status: :forbidden
      return
    end
    true
  end

  private

  private

  def set_current_context
    Current.user = current_user
    
    # Priorité 1: Header explicite X-Country-Id
    # Priorité 2: country_code du JWT (synced via Authenticatable)
    country_id = request.headers['X-Country-Id']
    
    if country_id.present? && country_id != 'undefined' && country_id != 'null'
      Current.country = Country.find_by(id: country_id)
    elsif @current_country_code.present? && @current_country_code != 'global'
      Current.country = Country.find_by(code: @current_country_code.upcase)
    end

    # Validation de sécurité: l'utilisateur doit avoir accès au pays sélectionné
    if Current.country
      unless current_user.super_admin? || current_user.countries.include?(Current.country)
        render json: { error: "Accès non autorisé au pays #{Current.country.name}" }, status: :forbidden
      end
    end
  end
end
