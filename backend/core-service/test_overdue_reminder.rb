# Test script for overdue reminders
# Current date: 2026-03-30
# Overdue date (5 days ago): 2026-03-25

country = Country.find_or_create_by!(code: 'TEST') { |c| c.name = 'Test Country' }
loan_type = LoanType.find_or_create_by!(name: 'Test Loan', country: country) do |lt|
  lt.monthly_rate = 0.01
  lt.duration_months = 12
end

user = User.find_or_create_by!(email: 'tester@scolaris.local') do |u|
  u.first_name = 'Test'
  u.last_name = 'User'
  u.role = 'super_admin'
  u.external_auth_id = SecureRandom.uuid
end

applicant = Stakeholder.find_or_create_by!(email: 'applicant@test.com') do |s|
  s.first_name = 'App'
  s.last_name = 'Licant'
  s.country = country
end

guarantor = Stakeholder.find_or_create_by!(email: 'guarantor@test.com') do |s|
  s.first_name = 'Gua'
  s.last_name = 'Rantor'
  s.stakeholder_type = :guarantor
  s.country = country
end

loan = LoanFolder.create!(
  country: country,
  loan_type: loan_type,
  applicant: applicant,
  guarantor: guarantor,
  created_by: user,
  amount_requested: 500_000,
  start_date: Date.today - 60,
  end_date: Date.today + 300
)

# Create an overdue installment (5 days ago)
overdue_installment = RepaymentPlan.create!(
  loan_folder: loan,
  installment_number: 1,
  due_date: 5.days.ago.to_date,
  principal_amount: 40_000,
  interest_amount: 5_000,
  total_amount: 45_000,
  remaining_principal: 460_000,
  status: :pending
)

puts "Created test loan #{loan.folder_number} with overdue installment on #{overdue_installment.due_date}"

# Run the service
puts "Running OverdueReminderService..."
Loans::OverdueReminderService.call
puts "Done."
