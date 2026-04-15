# frozen_string_literal: true
require 'test_helper'

class LoanFoldersControllerTest < ActionDispatch::IntegrationTest
  setup do
    ci_code = "CI#{SecureRandom.hex(2).upcase}"
    sn_code = "SN#{SecureRandom.hex(2).upcase}"
    @country_ci = Country.create!(name: 'Côte d\'Ivoire', code: ci_code, currency: 'XOF')
    @country_sn = Country.create!(name: 'Sénégal', code: sn_code, currency: 'XOF')
    @loan_type_ci = LoanType.create!(name: 'Consommation', duration_months: 12, monthly_rate: 3.2, country: @country_ci)
    @loan_type_sn = LoanType.create!(name: 'Consommation', duration_months: 12, monthly_rate: 3.2, country: @country_sn)

    # Créer les applicants et dossiers avec Current.country cohérent
    Current.country = @country_ci
    @applicant1 = Stakeholder.create!(first_name: 'Alice', last_name: 'Kone', email: 'alice@example.com', country: @country_ci)
    @applicant2 = Stakeholder.create!(first_name: 'Bob', last_name: 'Diop', email: 'bob@example.com', country: @country_ci)

    @ci_folder1 = LoanFolder.unscoped.create!(
      country: @country_ci,
      loan_type: @loan_type_ci,
      applicant: @applicant1,
      created_by: User.create!(email: 'creator1@example.com', external_auth_id: SecureRandom.uuid, role: 'internal'),
      amount_requested: 100000,
      status: :creation,
      created_at: 5.days.ago
    )
    @ci_folder2 = LoanFolder.unscoped.create!(
      country: @country_ci,
      loan_type: @loan_type_ci,
      applicant: @applicant2,
      created_by: User.create!(email: 'creator2@example.com', external_auth_id: SecureRandom.uuid, role: 'internal'),
      amount_requested: 200000,
      status: :submitted,
      created_at: 2.days.ago
    )

    Current.country = @country_sn
    @applicant_sn = Stakeholder.create!(first_name: 'Samba', last_name: 'Ndiaye', email: 'samba@example.com', country: @country_sn)
    @sn_folder = LoanFolder.unscoped.create!(
      country: @country_sn,
      loan_type: @loan_type_sn,
      applicant: @applicant_sn,
      created_by: User.create!(email: 'creator3@example.com', external_auth_id: SecureRandom.uuid, role: 'internal'),
      amount_requested: 300000,
      status: :validated,
      created_at: 10.days.ago
    )

    Current.country = nil
  end

  test 'index requires authentication' do
    get '/api/loans/loan_folders'
    assert_response :unauthorized
  end

  test 'super admin sees only current country when X-Country-Id is set' do
    # Super admin sans assignation de pays, mais Country forcé via header
    get '/api/loans/loan_folders', headers: headers_with_country(@country_ci, { 'role' => 'Super admin' })
    assert_response :success
    body = JSON.parse(@response.body)
    ids = body['data'].map { |d| d['id'] }
    assert_includes ids, @ci_folder1.id
    assert_includes ids, @ci_folder2.id
    refute_includes ids, @sn_folder.id
  end

  test 'search by applicant name and folder_number' do
    # Construire une requête qui matche Bob
    get '/api/loans/loan_folders', params: { query: 'Diop' }, headers: headers_with_country(@country_ci)
    assert_response :success
    body = JSON.parse(@response.body)
    ids = body['data'].map { |d| d['id'] }
    assert_includes ids, @ci_folder2.id
    refute_includes ids, @ci_folder1.id

    # Par numéro de dossier (généré), on récupère un préfixe commun (code pays)
    prefix = @ci_folder1.folder_number.split('-').first
    get '/api/loans/loan_folders', params: { query: prefix }, headers: headers_with_country(@country_ci)
    assert_response :success
    body2 = JSON.parse(@response.body)
    ids2 = body2['data'].map { |d| d['id'] }
    assert ids2.include?(@ci_folder1.id) || ids2.include?(@ci_folder2.id)
  end

  test 'date range filters by created_at between created_from and created_to' do
    from = 4.days.ago.to_date.to_s
    to = 1.day.ago.to_date.to_s
    get '/api/loans/loan_folders', params: { created_from: from, created_to: to }, headers: headers_with_country(@country_ci)
    assert_response :success
    body = JSON.parse(@response.body)
    ids = body['data'].map { |d| d['id'] }
    # seul ci_folder2 (2 jours) est dans la plage
    assert_includes ids, @ci_folder2.id
    refute_includes ids, @ci_folder1.id
  end

  test 'status filter and sorting work' do
    get '/api/loans/loan_folders', params: { status: 'submitted', sort: 'amount_requested', direction: 'desc' }, headers: headers_with_country(@country_ci)
    assert_response :success
    body = JSON.parse(@response.body)
    ids = body['data'].map { |d| d['id'] }
    assert_equal [@ci_folder2.id], ids
    meta = body['meta']
    assert meta['status_counts'].is_a?(Hash)
  end

  test 'pagination returns correct meta and respects per_page/page' do
    # Créer plus de dossiers pour CI
    15.times do |i|
      LoanFolder.unscoped.create!(
        country: @country_ci,
        loan_type: @loan_type_ci,
        applicant: @applicant1,
        created_by: User.create!(email: "creator_p#{i}@example.com", external_auth_id: SecureRandom.uuid, role: 'internal'),
        amount_requested: 50000 + i,
        status: :creation
      )
    end

    get '/api/loans/loan_folders', params: { per_page: 5, page: 2, sort: 'created_at', direction: 'desc' }, headers: headers_with_country(@country_ci)
    assert_response :success
    body = JSON.parse(@response.body)
    assert_equal 5, body['data'].size
    assert body['meta']['page']
    assert body['meta']['pages']
    assert body['meta']['count']
  end

  test 'non super user must be authorized for selected country' do
    # En-tête avec rôle Internal → le contrôleur exigera que l\'utilisateur ait le pays
    # Premier appel pour créer/sync l'utilisateur
    headers = headers_with_country(@country_ci, { 'role' => 'Internal', 'sub' => 'user-internal-1' })
    get '/api/loans/loan_folders', headers: headers
    assert_response :forbidden

    # Associer le pays au user et réessayer
    user = User.find_by(external_auth_id: 'user-internal-1')
    user.countries << @country_ci

    get '/api/loans/loan_folders', headers: headers
    assert_response :success
  end
end
