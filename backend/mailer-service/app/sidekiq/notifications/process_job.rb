# app/sidekiq/notifications/process_job.rb
module Notifications
  class ProcessJob
    include Sidekiq::Job

    def perform(payload)
      event_type = payload['event_type'] # ex: 'loan_created'
      
      class_name = "Notifications::Handlers::#{event_type.camelize}"
      handler_class = class_name.safe_constantize

      if handler_class
        handler_class.new(payload).call
      else
        Rails.logger.warn "[ProcessJob] Aucun handler trouvé pour : #{class_name}"
      end
    rescue => e
      Rails.logger.error "[ProcessJob] Erreur critique : #{e.message}"
    end
  end
end