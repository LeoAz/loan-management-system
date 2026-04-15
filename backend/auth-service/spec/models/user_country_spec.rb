# frozen_string_literal: true
require 'rails_helper'

RSpec.describe UserCountry, type: :model do
  let!(:role) { Role.where('LOWER(name) = ?', 'internal').first_or_create!(name: 'internal') }
  let!(:country) { Country.create!(name: 'TestLand', code: "TST#{SecureRandom.hex(2).upcase}") }
  let!(:user) do
    User.create!(
      username: "tester_#{SecureRandom.hex(3)}",
      email: "tester_#{SecureRandom.hex(3)}@example.com",
      password: 'Password123!',
      first_name: 'Test',
      last_name: 'User',
      role: role
    )
  end

  before do
    # Stub SQS publishing to avoid network and capture payload
    allow(EventPublisherService).to receive(:publish)
  end

  it 'publie un événement user.updated après création du lien' do
    expect(EventPublisherService).to receive(:publish) do |event_type, action, data|
      expect(event_type).to eq('user')
      expect(action).to eq('updated')
      expect(data[:auth_id]).to eq(user.id)
      # La liste des pays doit contenir le pays ajouté
      codes = Array(data[:country_codes]).map(&:to_s)
      expect(codes).to include(country.code.upcase)
    end

    # Création du lien -> déclenche after_commit
    UserCountry.create!(user: user, country: country)
  end

  it 'publie un événement user.updated après suppression du lien' do
    link = UserCountry.create!(user: user, country: country)
    # Reset des appels précédents
    allow(EventPublisherService).to receive(:publish)

    expect(EventPublisherService).to receive(:publish) do |event_type, action, data|
      expect(event_type).to eq('user')
      expect(action).to eq('updated')
      expect(data[:auth_id]).to eq(user.id)
      # Après suppression, la liste peut être vide
      codes = Array(data[:country_codes])
      expect(codes).not_to include(country.code.upcase)
    end

    link.destroy!
  end
end
