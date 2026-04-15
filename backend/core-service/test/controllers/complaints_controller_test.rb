# frozen_string_literal: true

require "test_helper"

class ComplaintsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @country = Country.create!(name: "Guinea", code: "GN", currency: "GNF")
    @loan_type = LoanType.create!(name: "Standard", country: @country, duration_months: 12, monthly_rate: 1.0)
    @user = User.create!(email: "admin@example.com", external_auth_id: SecureRandom.uuid, role: :super_admin)
    @user.countries << @country

    Current.country = @country
    @applicant = Stakeholder.create!(first_name: "John", last_name: "Doe", email: "john@example.com", country: @country)
    @loan_folder = LoanFolder.unscoped.create!(
      country: @country,
      loan_type: @loan_type,
      applicant: @applicant,
      created_by: @user,
      amount_requested: 5000,
      status: :validated
    )
    Current.country = nil
  end

  test "create complaint with files emits FILE_UPLOAD events" do
    file = fixture_file_upload("test/fixtures/files/test.pdf", "application/pdf")

    events_published = []
    # Utilisation d'un stub manuel
    EventPublisher.define_singleton_method(:publish) do |args|
      events_published << args
    end

    post "/api/loans/complaints",
         params: {
           complaint: {
             loan_folder_id: @loan_folder.id,
             complaint_date: Date.current.to_s,
             reason: "Test reason for termination",
             files: [ file ]
           }
         },
         headers: headers_with_country(@country, {
           "sub" => @user.external_auth_id,
           "email" => @user.email,
           "role" => "super_admin"
         }).merge("X-Country-Id" => @country.id)

    assert_response :created
    body = JSON.parse(@response.body)
    assert body["data"]["id"].present?

    # Vérifier que l'événement FILE/UPLOAD a été émis
    file_upload_event = events_published.find { |e| e[:event_type] == "FILE" && e[:action] == "UPLOAD" }
    assert file_upload_event.present?, "L'événement FILE/UPLOAD n'a pas été émis"
    assert_equal "test.pdf", file_upload_event[:data][:filename]
    assert_equal "Complaint", file_upload_event[:data][:metadata][:owner_type]
  end

  test "create complaint without files succeeds" do
    post "/api/loans/complaints",
         params: {
           complaint: {
             loan_folder_id: @loan_folder.id,
             complaint_date: Date.current.to_s,
             reason: "Test reason for termination"
           }
         },
         headers: headers_with_country(@country, {
           "sub" => @user.external_auth_id,
           "email" => @user.email,
           "role" => "super_admin"
         }).merge("X-Country-Id" => @country.id)

    puts "Response status: #{@response.status}"
    puts "Response body: #{@response.body}"

    assert_response :created
    body = JSON.parse(@response.body)
    assert body["data"]["id"].present?
  end

  test "create complaint fails for non-validated loan folder" do
    @loan_folder.update!(status: :creation)

    post "/api/loans/complaints",
         params: {
           complaint: {
             loan_folder_id: @loan_folder.id,
             complaint_date: Date.current.to_s,
             reason: "Test reason for termination"
           }
         },
         headers: headers_with_country(@country, {
           "sub" => @user.external_auth_id,
           "email" => @user.email,
           "role" => "super_admin"
         }).merge("X-Country-Id" => @country.id)

    assert_response :unprocessable_entity
    body = JSON.parse(@response.body)
    assert_match(/validés/, body["error"])
  end
end
