puts "--- [SEED] Nettoyage de la base de données ---"
# Nettoyage manuel avec destroy_all pour gérer les dépendances ActiveRecord
Repayment.destroy_all
RepaymentPlan.destroy_all
Complaint.destroy_all
LoanFolder.destroy_all
Stakeholder.destroy_all
Permission.destroy_all
LoanType.destroy_all
UserCountry.delete_all
# IMPORTANT: On NE supprime PAS les pays ici pour préserver ceux répliqués depuis l'auth-service.
# On ne supprime pas les Users pour éviter de casser les sessions en cours si on re-seed,
# ou on utilise find_or_create_by comme ci-dessus.

puts "--- [SEED] Utilisation des pays existants (répliqués) ---"
all_countries = Country.order(:code).to_a
if all_countries.empty?
  puts "⚠️ Aucun pays trouvé. Veuillez d'abord lancer la réplication des pays depuis l'auth-service."
end

puts "--- [SEED] Création des Types de Prêts par pays ---"
# Pour chaque pays, on crée des types spécifiques rattachés au pays
per_country_loan_types = {}
all_countries.each do |country|
  per_country_loan_types[country.id] = [
    LoanType.create!(
      name: "Prêt Études National",
      monthly_rate: 0.012,
      duration_months: 12,
      active: true,
      country: country
    ),
    LoanType.create!(
      name: "Prêt Mobilité Internationale",
      monthly_rate: 0.018,
      duration_months: 24,
      active: true,
      country: country
    )
  ]
end

puts "--- [SEED] Création des Utilisateurs et Permissions ---"

# 1. Le Super Admin (Accès total par défaut dans le code)
super_admin = User.find_or_create_by!(email: "admin@scolaris.com") do |u|
  u.external_auth_id = "75becc16-1a76-4f66-86c2-5a9c3be3dbb4"
  u.role = :super_admin
  u.first_name = "Admin"
  u.last_name = "Scolaris"
end

# 2. L'Admin Régional (Gère Cameroun et Sénégal)
admin_regional = User.find_or_create_by!(email: "supervisor.sn@scolaris.com") do |u|
  u.external_auth_id = "654a4bd9-658f-4360-8057-e07d0c23ed2c"
  u.role = :administrator
  u.first_name = "Supervisor"
  u.last_name = "Scolaris"
end
# Attache Mali et Sénégal s'ils existent (cohérent avec auth-service)
ml = Country.find_by(code: 'ML')
sn = Country.find_by(code: 'SN')
if ml && sn && !admin_regional.countries.exists?
  admin_regional.countries << [ml, sn]
end

# 3. L'Agent Interne (Togo uniquement + Permission restreinte)
agent_civ = User.find_or_create_by!(email: "agent.civ@scolaris.com") do |u|
  u.external_auth_id = "auth0|agent_civ_1"
  u.role = :internal
  u.first_name = "Agent"
  u.last_name = "CIV"
end
tg = Country.find_by(code: 'TG')
if tg && !agent_civ.countries.exists?
  agent_civ.countries << tg
end

# Donner une permission au type "Prêt Études National" du pays TG si présent
tg_type_national = tg ? LoanType.find_by(country: tg, name: "Prêt Études National") : nil
if tg_type_national
  Permission.find_or_create_by!(user: agent_civ, loan_type: tg_type_national) do |p|
    p.can_read = true
    p.can_create = true
    p.can_update = true
    p.can_delete = false
    p.description = "Accès standard pour la saisie des dossiers nationaux au Togo."
  end
end

puts "--- [SEED] Création d'un Stakeholder existant (pour test recherche Garant) ---"
# Ce garant pourra être retrouvé via l'endpoint /stakeholders/search?id_number=ID-999
garant_country = tg || all_countries.first
if garant_country
  garant_existant = Stakeholder.create!(
    first_name: "Jean",
    last_name: "Garant",
    email: "jean.garant@example.com",
    id_number: "ID-999",
    id_type: "CNI",
    phone: "+2250102030405",
    stakeholder_type: :guarantor,
    country: garant_country
  )
else
  puts "⚠️ Aucun pays disponible pour créer le garant de test, étape ignorée."
  garant_existant = nil
end

puts "--- [SEED] Génération de dossiers de test ---"
# Création de quelques dossiers pour peupler l'index
15.times do |i|
  next if all_countries.empty?

  country = all_countries.sample
  # Choisir un type de prêt rattaché AU MÊME pays
  l_type = LoanType.where(country: country).sample
  
  # Applicant
  applicant = Stakeholder.create!(
    first_name: "Etudiant_#{i}",
    last_name: "Scolaris",
    email: "student_#{i}@test.com",
    id_number: "ID-STUD-#{i}",
    stakeholder_type: :applicant,
    country: country,
    amplitude_account_number: [nil, "ACC-#{country.code}-#{1000 + i}"].sample,
    birth_date: Date.new(1995, 1, 1) + i.days
  )

  # Guarantor (1 sur 2) — sinon on garde nil
  guarantor = if i.even?
    Stakeholder.create!(
      first_name: "Garant_#{i}",
      last_name: "Scolaris",
      email: "guarantor_#{i}@test.com",
      id_number: "ID-GUA-#{i}",
      stakeholder_type: :guarantor,
      country: country,
      phone: "+#{rand(221..237)}010203#{format('%02d', i)}"
    )
  else
    nil
  end

  # Dossier (la génération du numéro est gérée par le callback si non fourni)
  folder = LoanFolder.create!(
    country: country,
    loan_type: l_type,
    applicant: applicant,
    guarantor: guarantor || (i == 1 ? garant_existant : nil),
    created_by: [super_admin, admin_regional].sample,
    amount_requested: rand(200_000..2_000_000),
    status: :creation
  )

  LoanActivity.log(folder, 'folder.created', "Création initiale du dossier", folder.created_by)

  # Documents simulés (visuel seulement)
  # - 1 doc sur le dossier
  Document.create!(
    documentable: folder,
    file_service_identifier: "file_uuid_folder_#{i}",
    filename: "justificatif_revenu_#{i}.pdf",
    category: "INCOME_PROOF"
  )
  LoanActivity.log(folder, 'document.uploaded', "Nouveau document ajouté : justificatif_revenu_#{i}.pdf", folder.created_by)

  # - 1 doc sur l'applicant
  Document.create!(
    documentable: applicant,
    file_service_identifier: "file_uuid_applicant_#{i}",
    filename: "piece_identite_#{i}.pdf",
    category: "ID_CARD"
  )
  LoanActivity.log(folder, 'document.uploaded', "Nouveau document ajouté : piece_identite_#{i}.pdf", folder.created_by)

  # - 1 doc sur le garant s'il existe
  if folder.guarantor
    Document.create!(
      documentable: folder.guarantor,
      file_service_identifier: "file_uuid_guarantor_#{i}",
      filename: "attestation_residence_#{i}.pdf",
      category: "RESIDENCY_CERT"
    )
    LoanActivity.log(folder, 'document.uploaded', "Nouveau document ajouté : attestation_residence_#{i}.pdf", folder.created_by)
  end

  # Simuler des transitions d'état pour certains dossiers
  case i % 3
  when 1 # Soumis
    folder.update!(status: :submitted)
    LoanActivity.log(folder, 'folder.submitted', "Dossier soumis pour validation", folder.created_by)
  when 2 # Validé
    folder.update!(status: :submitted)
    LoanActivity.log(folder, 'folder.submitted', "Dossier soumis pour validation", folder.created_by)
    folder.update!(status: :validated)
    LoanActivity.log(folder, 'folder.validated', "Dossier validé et mis en force", [super_admin, admin_regional].sample)

    puts "   -> Création du plan de remboursement pour le dossier #{folder.folder_number}"
    # Création d'un plan de remboursement simple pour les dossiers validés
    total_amount = folder.amount_requested
    interest_rate = folder.loan_type.monthly_rate
    duration = folder.loan_type.duration_months
    monthly_installment = (total_amount * (1 + (interest_rate * duration))) / duration

    duration.times do |m|
      rp = RepaymentPlan.new(
        loan_folder: folder,
        installment_number: m + 1,
        due_date: folder.updated_at + (m + 1).months,
        principal_amount: total_amount / duration,
        interest_amount: (total_amount * interest_rate),
        total_amount: monthly_installment,
        remaining_principal: total_amount - ((m + 1) * (total_amount / duration)),
        status: :pending
      )
      if rp.save
        puts "      [OK] Plan #{m+1} créé"
      else
        puts "      [ERR] Erreur plan #{m+1}: #{rp.errors.full_messages.join(', ')}"
      end
    end

    # Ajouter quelques remboursements pour certains dossiers validés
    if i % 4 == 2
      plan_item = folder.repayment_plans.first
      Repayment.create!(
        loan_folder: folder,
        repayment_plan: plan_item,
        amount: plan_item.total_amount,
        payment_date: plan_item.due_date - 2.days,
        payment_method: "Virement",
        status: :validated
      )
      puts "   -> Remboursement créé pour le dossier #{folder.folder_number}"
      LoanActivity.log(folder, 'repayment.recorded', "Remboursement de #{plan_item.total_amount} enregistré", folder.created_by)
    end

    # Création d'une demande de résiliation (Complaint) pour un dossier validé spécifique
    if i == 2
      Complaint.create!(
        loan_folder: folder,
        created_by: [super_admin, admin_regional].sample,
        complaint_date: Time.current,
        reason: "L'étudiant a arrêté ses études prématurément.",
        status: :pending
      )
      puts "   -> Plainte créée pour le dossier #{folder.folder_number}"
      LoanActivity.log(folder, 'complaint.submitted', "Demande de résiliation soumise", folder.created_by)
    end

  when 0 # Rejeté (sauf si i=0, on garde creation)
    if i > 0
      folder.update!(status: :submitted)
      LoanActivity.log(folder, 'folder.submitted', "Dossier soumis pour validation", folder.created_by)
      folder.update!(status: :rejected, rejection_comment: "Documents incomplets", rejected_at: Time.current)
      LoanActivity.log(folder, 'folder.rejected', "Dossier rejeté: Documents incomplets", [super_admin, admin_regional].sample)
    end
  end
end

puts "--- ✅ SEED TERMINÉ AVEC SUCCÈS ---"
puts "Utilisateurs synchronisés :"
puts "- Super Admin : admin@scolaris.com (auth_id: 75becc16-1a76-4f66-86c2-5a9c3be3dbb4)"
puts "- Admin Régional (CMR/SEN) : supervisor.sn@scolaris.com (auth_id: 654a4bd9-658f-4360-8057-e07d0c23ed2c)"
puts "- Agent CIV (Type National uniquement) : agent.civ@scolaris.com"
puts "Garant pour test recherche : ID-999"