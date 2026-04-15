require_relative 'environment'
Rails.application.eager_load!
require_relative '../app/workers/loan_event_worker'