class DirectNotificationsController < ApplicationController
  # On désactive la vérification CSRF car c'est une API de service à service
  # skip_before_action :verify_authenticity_token 

  def create
    if Notifications::Dispatcher.dispatch(notification_params)
      render json: { 
        status: 'success', 
        message: 'Notification envoyée au worker' 
      }, status: :accepted
    else
      render json: { 
        status: 'error', 
        message: 'Données invalides (email et type requis)' 
      }, status: :unprocessable_entity
    end
  end

  private

  def notification_params
    params.require(:notification).permit(:type, :phone_number, :message, :recipient, metadata: {})
  end
end