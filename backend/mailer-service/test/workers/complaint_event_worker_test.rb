# frozen_string_literal: true
require 'test_helper'
require 'mocha/minitest'

class ComplaintEventWorkerTest < ActiveSupport::TestCase
  setup do
    ActionMailer::Base.deliveries.clear
  end

  test 'sends email with attachment on COMPLAINT_SUBMITTED' do
    payload = {
      'event_type' => 'COMPLAINT_SUBMITTED',
      'payload' => {
        'id' => 123,
        'folder_number' => 'TG-SCF-20260001-JOHN_DOE',
        'reason' => 'Demande de résiliation pour convenance personnelle',
        'country_name' => 'Togo',
        'applicant_name' => 'John Doe',
        'admin_recipients' => ['admin@example.com'],
        'document_key' => 'complaints/123/attachment.pdf'
      }
    }

    # Mock S3 response
    s3_mock = mock()
    s3_response_mock = mock()
    s3_response_mock.stubs(:body).returns(StringIO.new("fake pdf content"))
    
    Aws::S3::Client.any_instance.stubs(:get_object).returns(s3_response_mock)

    LoanEventWorker.new.perform(nil, payload.to_json)

    assert_equal 1, ActionMailer::Base.deliveries.size
    mail = ActionMailer::Base.deliveries.first
    assert_match(/Nouvelle demande de résiliation TG-SCF-20260001-JOHN_DOE/, mail.subject)
    assert_equal ['admin@example.com'], mail.to
    
    assert_equal 1, mail.attachments.size
    assert_equal 'attachment.pdf', mail.attachments.first.filename
    assert_equal 'fake pdf content', mail.attachments.first.body.raw_source
  end
end
