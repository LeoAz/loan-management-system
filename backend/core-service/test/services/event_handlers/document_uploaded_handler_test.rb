# frozen_string_literal: true
require 'test_helper'

class DocumentUploadedHandlerTest < ActiveSupport::TestCase
  setup do
    @country = Country.create!(name: 'Guinea', code: 'GN', currency: 'GNF')
    @user = User.create!(email: 'admin@example.com', external_auth_id: SecureRandom.uuid, role: :super_admin)
    @loan_type = LoanType.create!(name: 'Standard', country: @country, duration_months: 12, monthly_rate: 1.0)
    
    Current.country = @country
    @applicant = Stakeholder.create!(first_name: 'John', last_name: 'Doe', email: 'john@example.com', country: @country)
    @loan_folder = LoanFolder.unscoped.create!(
      country: @country,
      loan_type: @loan_type,
      applicant: @applicant,
      created_by: @user,
      amount_requested: 5000,
      status: :creation
    )
    Current.country = nil
  end

  test 'calls process_event and links document to owner' do
    payload = {
      file_service_identifier: 'fs-identifier-456',
      owner_type: 'LoanFolder',
      owner_id: @loan_folder.id,
      category: 'identity',
      filename: 'passport.pdf'
    }

    assert_difference '@loan_folder.documents.count', 1 do
      EventHandlers::DocumentUploadedHandler.new.call(payload)
    end

    document = @loan_folder.documents.last
    assert_equal 'fs-identifier-456', document.file_service_identifier
    assert_equal 'passport.pdf', document.filename
    assert_equal 'identity', document.category
  end

  test 'logs activity when document is attached' do
    payload = {
      file_service_identifier: 'fs-789',
      owner_type: 'LoanFolder',
      owner_id: @loan_folder.id,
      category: 'income',
      filename: 'payslip.pdf'
    }

    assert_difference 'LoanActivity.count', 1 do
      EventHandlers::DocumentUploadedHandler.new.call(payload)
    end

    activity = LoanActivity.where(key: 'document.attached').last
    assert_not_nil activity
    assert_equal @loan_folder.id, activity.loan_folder_id
    assert_match(/payslip.pdf/, activity.description)
  end

  test 'does nothing if owner is not found' do
    payload = {
      file_service_identifier: 'fs-123',
      owner_type: 'LoanFolder',
      owner_id: SecureRandom.uuid,
      category: 'identity',
      filename: 'test.pdf'
    }

    assert_no_difference 'Document.count' do
      EventHandlers::DocumentUploadedHandler.new.call(payload)
    end
  end
end
