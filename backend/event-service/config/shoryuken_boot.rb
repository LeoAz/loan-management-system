require_relative 'environment'
Rails.application.eager_load!
require_relative '../app/workers/event_worker'