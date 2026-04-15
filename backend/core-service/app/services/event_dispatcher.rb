# backend/core-service/app/services/event_dispatcher.rb
class EventDispatcher
  HANDLERS = {
    "user_created" => EventHandlers::Users::UserCreatedHandler,
    "user_updated" => EventHandlers::Users::UserUpdatedHandler,
    "user_deleted" => EventHandlers::Users::UserDeletedHandler,

    "country_created" => EventHandlers::Countries::CountryCreatedHandler,
    "country_updated" => EventHandlers::Countries::CountryUpdatedHandler,
    "country_deleted" => EventHandlers::Countries::CountryDeletedHandler,

    "loan_folder_created"   => EventHandlers::LoanCreatedHandler,
    "loan_folder_submitted" => EventHandlers::LoanSubmittedHandler,
    "loan_folder_validated" => EventHandlers::LoanValidatedHandler,
    "loan_folder_rejected"  => EventHandlers::LoanRejectedHandler,
    "loan_folder_closed"    => EventHandlers::LoanClosedHandler,

    "LOAN_CREATED"   => EventHandlers::LoanCreatedHandler,
    "LOAN_SUBMITTED" => EventHandlers::LoanSubmittedHandler,
    "LOAN_APPROVED"  => EventHandlers::LoanValidatedHandler,
    "LOAN_REJECTED"  => EventHandlers::LoanRejectedHandler,
    "LOAN_CLOSED"    => EventHandlers::LoanClosedHandler,
    "REPAYMENT_CREATED" => EventHandlers::RepaymentCreatedHandler,
    "DOCUMENT_UPLOADED" => EventHandlers::DocumentUploadedHandler
  }.freeze

  def self.dispatch(message)
    # Support pour les clés sous forme de symboles
    event_type = (message["event_type"] || message[:event_type])
    action     = (message["action"] || message[:action])

    event_name = action.present? ? "#{event_type}_#{action}" : event_type

    payload = message["data"] || message["payload"] || message[:data] || message[:payload]

    # LOG POUR DEBUG
    Rails.logger.info "🔍 [Dispatcher] Message complet : #{message.inspect}"
    Rails.logger.info "🔍 [Dispatcher] Event Name calculé : #{event_name}"
    Rails.logger.info "🔍 [Dispatcher] Handlers connus : #{HANDLERS.keys.inspect}"

    handler_class = HANDLERS[event_name] || HANDLERS[event_type]

    if handler_class
      Rails.logger.info "--- 📥 [Dispatcher] Routing #{event_name || event_type} to #{handler_class} ---"
      handler_class.new.call(payload)
    else
      Rails.logger.warn "⚠️ [Dispatcher] No handler found for event: #{event_name} (Raw type: #{event_type})"
    end
  end
end
