# frozen_string_literal: true

ENV['RAILS_ENV'] ||= 'test'
require_relative '../config/environment'
require 'rails/test_help'
# require 'minitest/autorun'
# require 'minitest/mock' # Absent dans l'environnement Docker

# Configure JWT secret for tests
ENV['DEVISE_JWT_SECRET_KEY'] ||= 'testsecret'

module JwtTestHelper
  def jwt_for(payload = {})
    generated_sub = payload['sub'] || SecureRandom.uuid
    default_payload = {
      'sub' => generated_sub,
      'email' => "tester+#{generated_sub}@example.com",
      'username' => 'tester',
      'role' => 'Super admin',
      'exp' => 2.hours.from_now.to_i
    }
    JWT.encode(default_payload.merge(payload), ENV['DEVISE_JWT_SECRET_KEY'], 'HS256')
  end

  def auth_headers_for(payload = {})
    token = jwt_for(payload)
    { 'Authorization' => "Bearer #{token}" }
  end

  def headers_with_country(country, payload = {})
    auth_headers_for(payload).merge({ 'X-Country-Id' => country.id.to_s })
  end
end

class ActiveSupport::TestCase
  include JwtTestHelper
  parallelize(workers: :number_of_processors)
  # Add more helper methods to be used by all tests here...
end
