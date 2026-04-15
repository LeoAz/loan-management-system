module Notifications
  class Dispatcher
    def self.dispatch(params)
      # On convertit en Hash avec accès indifférent (permet [:email] ou ["email"])
      payload = params.to_h.with_indifferent_access

      # Validation de base
      if payload[:email].blank? || payload[:type].blank?
        Rails.logger.warn "[Dispatcher] Payload invalide : #{payload.inspect}"
        return false
      end

      # Envoi au worker Sidekiq
      Notifications::DeliveryJob.perform_later(payload.to_h)
      
      true
    end
  end
end