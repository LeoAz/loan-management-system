require 'test_helper'

class CountryScopingTest < ActiveSupport::TestCase
  setup do
    sn_code = "SN#{SecureRandom.hex(2).upcase}"
    ci_code = "CI#{SecureRandom.hex(2).upcase}"

    @country_sn = Country.create!(name: 'Senegal', code: sn_code, currency: 'XOF')
    @country_ci = Country.create!(name: 'Cote d\'Ivoire', code: ci_code, currency: 'XOF')
    
    @user = User.create!(
      email: "test+#{SecureRandom.hex(4)}@example.com", 
      external_auth_id: SecureRandom.uuid, 
      role: 'administrator'
    )
    @user.countries << @country_sn
    @user.countries << @country_ci

    # On simule un Stakeholder lié au Sénégal
    Current.country = @country_sn
    @stakeholder_sn = Stakeholder.create!(
      first_name: 'Jean',
      last_name: 'Dupont',
      country: @country_sn,
      stakeholder_type: :applicant
    )

    # On simule un Stakeholder lié à la CI
    Current.country = @country_ci
    @stakeholder_ci = Stakeholder.create!(
      first_name: 'Marie',
      last_name: 'Koné',
      country: @country_ci,
      stakeholder_type: :applicant
    )

    @loan_type_sn = LoanType.create!(name: 'Personal Loan', monthly_rate: 1.5, duration_months: 12, country: @country_sn)
    @loan_type_ci = LoanType.create!(name: 'Personal Loan', monthly_rate: 1.5, duration_months: 12, country: @country_ci)

    # Dossiers
    Current.country = @country_sn
    @folder_sn = LoanFolder.create!(
      country: @country_sn,
      applicant: @stakeholder_sn,
      loan_type: @loan_type_sn,
      amount_requested: 1000,
      created_by: @user
    )

    Current.country = @country_ci
    @folder_ci = LoanFolder.create!(
      country: @country_ci,
      applicant: @stakeholder_ci,
      loan_type: @loan_type_ci,
      amount_requested: 2000,
      created_by: @user
    )

    Current.country = nil
  end

  test "LoanFolder is scoped by Current.country" do
    Current.country = @country_sn
    assert_includes LoanFolder.all, @folder_sn
    refute_includes LoanFolder.all, @folder_ci

    Current.country = @country_ci
    assert_includes LoanFolder.all, @folder_ci
    refute_includes LoanFolder.all, @folder_sn

    Current.country = nil
    assert_includes LoanFolder.all, @folder_sn
    assert_includes LoanFolder.all, @folder_ci
  end

  test "Stakeholder is scoped by Current.country" do
    Current.country = @country_sn
    assert_includes Stakeholder.all, @stakeholder_sn
    # Ce test devrait échouer si Stakeholder n'inclut pas CountryScoped
    refute_includes Stakeholder.all, @stakeholder_ci

    Current.country = @country_ci
    assert_includes Stakeholder.all, @stakeholder_ci
    refute_includes Stakeholder.all, @stakeholder_sn

    Current.country = nil
    assert_includes Stakeholder.all, @stakeholder_sn
    assert_includes Stakeholder.all, @stakeholder_ci
  end

  test "automatic assignment of country on create" do
    Current.country = @country_sn
    
    new_stakeholder = Stakeholder.create!(
      first_name: 'Test',
      last_name: 'Auto',
      stakeholder_type: :applicant
    )
    assert_equal @country_sn, new_stakeholder.country

    new_folder = LoanFolder.create!(
      applicant: @stakeholder_sn,
      loan_type: @loan_type_sn,
      amount_requested: 500,
      created_by: @user
    )
    assert_equal @country_sn, new_folder.country
  end
end
