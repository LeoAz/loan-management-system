module Notifications
  module Handlers
    class BaseHandler
      attr_reader :payload

      def initialize(payload)
        @payload = payload
      end

      def call
        raise NotImplementedError, "#{self.class} doit implémenter la méthode #call"
      end
    end
  end
end