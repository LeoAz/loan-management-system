module Notifications
  class DeliveryJob < ApplicationJob
    queue_as :mailers

    def perform(payload)
      UniversalMailer.send_notification(payload).deliver_now
    end
  end
end