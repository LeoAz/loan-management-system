# frozen_string_literal: true
require 'test_helper'

class LoanFolderEventTest < ActiveSupport::TestCase
  setup do
    Country.delete_all
    LoanType.delete_all
    Stakeholder.delete_all
    User.delete_all
    LoanFolder.delete_all
  end

  test 'publishes LOAN_SUBMITTED with enriched payload and global admin recipients' do
    country = Country.find_or_create_by!(code: 'TG') { |c| c.name = 'Togo' }
    loan_type = LoanType.find_or_create_by!(name: 'Test') { |lt| lt.monthly_rate = 1.5; lt.duration_months = 12 }
    applicant = Stakeholder.create!(first_name: 'John', last_name: 'Doe')
    creator = User.create!(email: 'creator@example.com', role: :administrator)
    admin1 = User.create!(email: 'admin1@example.com', role: :administrator)
    admin2 = User.create!(email: 'super@example.com', role: :super_admin)

    loan = LoanFolder.create!(
      country: country,
      loan_type: loan_type,
      applicant: applicant,
      created_by: creator,
      amount_requested: 1000,
      start_date: 1.day.ago,
      end_date: 1.month.from_now
    )

    # Stub SQS client
    messages = []
    sqs_double = Minitest::Mock.new
    sqs_double.expect :send_message, true do |args|
      messages << args
    end

    Aws::SQS::Client.stub :new, sqs_double do
      # Déclenche la publication (after_create_commit si submitted)
      EventPublisher.publish(event_type: 'loan_folder', action: 'submitted', data: { id: loan.id })
    end

    assert_equal 1, messages.size, 'un message SQS doit être émis'

    body = JSON.parse(messages.first[:message_body])
    assert_equal 'LOAN_SUBMITTED', body['event_type']
    payload = body['payload']

    assert_equal loan.folder_number, payload['folder_number']
    assert_equal loan.amount_requested.to_s, payload['amount_requested'].to_s
    assert_equal country.id, payload['country_id']
    assert_equal 'Togo', payload['country_name']
    assert_equal 'John Doe', payload['applicant_name']

    # Destinataires globaux (tous les admins + super admins)
    assert_includes payload['admin_recipients'], 'admin1@example.com'
    assert_includes payload['admin_recipients'], 'super@example.com'
  end
end
