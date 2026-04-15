# frozen_string_literal: true
require 'test_helper'

class LoanSubmittedHandlerTest < ActiveSupport::TestCase
  test 'uploads a marker to S3 on LOAN_SUBMITTED' do
    payload = {
      'folder_number' => 'TG-SCF-20260001-JOHN_DOE',
      'country_name' => 'Togo'
    }

    put_args = []
    s3_double = Minitest::Mock.new
    s3_double.expect :put_object, true do |args|
      put_args << args
    end

    Aws::S3::Client.stub :new, s3_double do
      Events::Handlers::LoanSubmitted.call(payload)
    end

    assert_equal 1, put_args.size, 'un upload S3 doit être exécuté'
    args = put_args.first
    assert_match %r{markers/loan_submitted_TG-SCF-20260001-JOHN_DOE\.txt}, args[:key]
    assert_includes args[:body], 'Event: LOAN_SUBMITTED'
  end
end
