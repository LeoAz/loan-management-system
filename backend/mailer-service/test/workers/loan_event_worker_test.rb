# frozen_string_literal: true
require 'test_helper'

class LoanEventWorkerTest < ActiveSupport::TestCase
  setup do
    ActionMailer::Base.deliveries.clear
  end

  test 'sends email with correct subject and variables on LOAN_SUBMITTED' do
    payload = {
      'event_type' => 'LOAN_SUBMITTED',
      'payload' => {
        'folder_number' => 'TG-SCF-20260001-JOHN_DOE',
        'amount_requested' => 1500,
        'country_name' => 'Togo',
        'applicant_name' => 'John Doe',
        'status' => 'submitted',
        'admin_recipients' => ['admin@example.com']
      }
    }

    LoanEventWorker.new.perform(nil, payload.to_json)

    assert_equal 1, ActionMailer::Base.deliveries.size
    mail = ActionMailer::Base.deliveries.first
    assert_match(/Nouveau dossier de prêt soumis TG-SCF-20260001-JOHN_DOE/, mail.subject)
    assert_equal ['admin@example.com'], mail.to
  end

  test 'sends email with rejection subject and comment on LOAN_REJECTED' do
    payload = {
      'event_type' => 'LOAN_REJECTED',
      'payload' => {
        'folder_number' => 'TG-SCF-20260001-JOHN_DOE',
        'rejection_comment' => 'Pièce manquante',
        'status' => 'rejected',
        'admin_recipients' => ['admin@example.com']
      }
    }

    LoanEventWorker.new.perform(nil, payload.to_json)

    assert_equal 1, ActionMailer::Base.deliveries.size
    mail = ActionMailer::Base.deliveries.first
    assert_match(/Dossier rejeté TG-SCF-20260001-JOHN_DOE/, mail.subject)
    assert_equal ['admin@example.com'], mail.to
  end
end
