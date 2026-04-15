puts "--- Début du peuplement de la base (idempotent) ---"

# Astuce: ne pas purger pour éviter de perdre des données locales
# Utiliser des upserts/find_or_create_by pour rendre le seed idempotent

# 1. Permissions
puts "Création/mise à jour des permissions..."
permissions_data = [
  { name: 'user.read',    description: 'Voir la liste et le détail des utilisateurs' },
  { name: 'user.create',  description: 'Créer de nouveaux membres du staff ou étudiants' },
  { name: 'user.update',  description: 'Modifier les informations des utilisateurs' },
  { name: 'user.delete',  description: 'Désactiver ou supprimer des comptes' },
  { name: 'user.manage',  description: 'Gestion totale des utilisateurs' },
  { name: 'role.read',    description: 'Consulter les rôles et leurs permissions' },
  { name: 'role.manage',  description: 'Créer, modifier et assigner des permissions aux rôles' },
  { name: 'country.read',  description: 'Voir la liste des pays' },
  { name: 'country.manage', description: 'Gestion totale des pays' },
  { name: 'loan.read',    description: 'Consulter les demandes de prêt' },
  { name: 'loan.create',  description: 'Soumettre une demande de prêt' },
  { name: 'loan.update',  description: 'Modifier une demande de prêt' },
  { name: 'loan.approve', description: 'Valider ou refuser les prêts' }
]

all_perms = permissions_data.each_with_object({}) do |p_data, hash|
  perm = Permission.find_or_initialize_by(name: p_data[:name])
  perm.description = p_data[:description]
  perm.save!
  hash[p_data[:name]] = perm
end

# 2. Rôles
puts "Création/mise à jour des rôles..."
roles = {
  super_admin: Role.find_by(name: 'super_admin') || Role.find_by(name: 'Super admin') || Role.create!(name: 'super_admin'),
  admin:       Role.find_by(name: 'administrator') || Role.find_by(name: 'Administrator') || Role.create!(name: 'administrator'),
  supervisor:  Role.find_by(name: 'supervisor') || Role.find_by(name: 'Supervisor') || Role.create!(name: 'supervisor'),
  internal:    Role.find_by(name: 'internal') || Role.find_by(name: 'Internal') || Role.create!(name: 'internal'),
  student:     Role.find_by(name: 'student') || Role.find_by(name: 'Student') || Role.create!(name: 'student')
}

# 3. Assignations de permissions aux rôles (synchronisation)
roles[:super_admin].permissions = Permission.all
roles[:admin].permissions = [all_perms['user.manage'], all_perms['role.manage'], all_perms['country.manage'], all_perms['loan.read']].compact
roles[:supervisor].permissions = [all_perms['user.read'], all_perms['loan.read'], all_perms['loan.approve']].compact
roles[:internal].permissions = [all_perms['loan.read'], all_perms['loan.update']].compact
roles[:student].permissions = [all_perms['loan.read'], all_perms['loan.create']].compact

# 4. Pays
puts "Création/mise à jour des pays..."
countries = {
  bj: Country.find_or_initialize_by(code: 'BJ').tap { |c| c.name = 'Bénin';   c.save! },
  ml: Country.find_or_initialize_by(code: 'ML').tap { |c| c.name = 'Mali';    c.save! },
  sn: Country.find_or_initialize_by(code: 'SN').tap { |c| c.name = 'Sénégal'; c.save! },
  tg: Country.find_or_initialize_by(code: 'TG').tap { |c| c.name = 'Togo';    c.save! }
}

# 5. Utilisateurs
puts "Création/mise à jour des comptes types..."
# Super admin: identifiants configurables via variables d'env pour plus de sécurité
SUPER_ADMIN_EMAIL    = ENV.fetch('SUPER_ADMIN_EMAIL',    'admin@scolaris.com')
SUPER_ADMIN_USERNAME = ENV.fetch('SUPER_ADMIN_USERNAME', 'admin_general')
SUPER_ADMIN_PASSWORD = ENV.fetch('SUPER_ADMIN_PASSWORD', 'Password!123')
SUPER_ADMIN_ID       = '75becc16-1a76-4f66-86c2-5a9c3be3dbb4'

super_admin = User.find_by(id: SUPER_ADMIN_ID) || User.find_by(email: SUPER_ADMIN_EMAIL) || User.new(id: SUPER_ADMIN_ID)
super_admin.email      = SUPER_ADMIN_EMAIL
super_admin.username   = SUPER_ADMIN_USERNAME
super_admin.password   = SUPER_ADMIN_PASSWORD
super_admin.first_name = 'Staff'
super_admin.last_name  = 'Admin'
super_admin.role       = roles[:super_admin]
super_admin.job_title  = roles[:super_admin].name
super_admin.save!

# Associer au moins un pays pour permettre la connexion avec filtrage par pays
super_admin.countries = [countries[:bj], countries[:sn], countries[:ml], countries[:tg]]

# Comptes de démo supplémentaires
[
  { id: '654a4bd9-658f-4360-8057-e07d0c23ed2c', u: 'supervisor_sn', e: 'supervisor.sn@scolaris.com', r: roles[:supervisor], c: [countries[:sn]] },
  { id: 'auth0|agent_civ_1', u: 'agent_civ', e: 'agent.civ@scolaris.com', r: roles[:internal], c: [countries[:tg]] } # TG utilisé comme fallback si CIV absent
].each do |data|
  user = User.find_by(id: data[:id]) || User.find_by(email: data[:e]) || User.find_by(username: data[:u]) || User.new(id: data[:id])
  user.id         = data[:id] if user.new_record?
  user.email      = data[:e]
  user.username   = data[:u]
  user.password   = 'password123'
  user.first_name = 'Staff'
  user.last_name  = data[:u].capitalize
  user.role       = data[:r]
  user.job_title  = data[:r].name
  begin
    user.save!
  rescue ActiveRecord::RecordInvalid => e
    puts "Erreur lors du seed de l'utilisateur #{data[:e]} : #{e.message}"
    puts "Détails: #{user.inspect}"
    raise e
  end
  user.countries = data[:c] if data[:c]
end

# 6. Génération auto d'étudiants de test (si absents)
puts "Génération d'étudiants supplémentaires..."
5.times do |i|
  u = User.find_or_initialize_by(email: "student#{i}@test.com")
  next if u.persisted?
  u.username   = "student_#{i}"
  u.password   = 'password123'
  u.first_name = 'Student'
  u.last_name  = "Number #{i}"
  u.role       = roles[:student]
  u.job_title  = 'Student'
  u.save!
  u.countries << countries.values.sample
end

puts "--- Terminé ! (Super admin: #{SUPER_ADMIN_EMAIL} / #{SUPER_ADMIN_PASSWORD}) ---"