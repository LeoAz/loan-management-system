namespace :events do
  desc 'Create a TG loan folder and publish LOAN_SUBMITTED (auto) and LOAN_REJECTED'
  task test_loan: :environment do
    country = Country.find_or_create_by!(code: 'TG') { |c| c.name = 'Togo' }

    loan_type = LoanType.find_or_create_by!(name: 'Conso', country: country) do |lt|
      lt.monthly_rate = 0.02
      lt.duration_months = 12
    end

    super_admin = User.find_or_create_by!(email: 'super.admin@scolaris.com') do |u|
      u.first_name = 'Super'
      u.last_name  = 'Admin'
      u.role       = 'super_admin'
      u.external_auth_id = SecureRandom.uuid
    end

    admin_tg = User.find_or_create_by!(email: 'admin.tg@scolaris.com') do |u|
      u.first_name = 'Admin'
      u.last_name  = 'TG'
      u.role       = 'administrator'
      u.external_auth_id = SecureRandom.uuid
    end

    admin_tg.countries << country unless admin_tg.countries.exists?(country.id)

    applicant = Stakeholder.find_or_create_by!(email: 'applicant.tg@scolaris.com') do |s|
      s.first_name = 'Jean'
      s.last_name  = 'Kouassi'
      s.birth_date = Date.new(1990,1,1)
      s.amplitude_account_number = 'ACC-123'
      s.country = country
    end

    # Clear existing loans for this applicant to avoid validation errors
    LoanFolder.where(applicant: applicant).destroy_all

    loan = LoanFolder.create!(
      country: country,
      loan_type: loan_type,
      applicant: applicant,
      created_by: super_admin,
      amount_requested: 1_000_000,
      start_date: Date.today,
      end_date: Date.today + 30
    )

    puts "Created LoanFolder: #{loan.folder_number} (status=#{loan.status})"

    # Publier un rejet (avec commentaire)
    EventPublisher.publish(
      event_type: 'loan_folder',
      action: 'rejected',
      data: { id: loan.id, rejection_comment: 'Pièces manquantes' }
    )

    puts 'Published LOAN_REJECTED for the created loan.'
  end
  desc 'Ensure SQS queues exist in Localstack'
  task ensure_queues: :environment do
    client = Aws::SQS::Client.new(
      endpoint: ENV.fetch('AWS_SQS_ENDPOINT', 'http://localstack:4566'),
      region: ENV.fetch('AWS_DEFAULT_REGION', 'us-east-1'),
      access_key_id: 'test',
      secret_access_key: 'test'
    )

    %w[scolaris-events-queue scolaris-mailer-queue scolaris-file-uploads-queue scolaris-core-internal-events].each do |q|
      attrs = {}
      if q.end_with?('.fifo')
        attrs['FifoQueue'] = 'true'
        attrs['ContentBasedDeduplication'] = 'false'
      end
      
      client.create_queue(queue_name: q, attributes: attrs)
      puts "Queue ensured: #{q} (FIFO: #{attrs['FifoQueue'] || 'false'})"
    end
  end
end
