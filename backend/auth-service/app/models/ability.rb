# app/models/ability.rb
class Ability
  include CanCan::Ability

  def initialize(user)
    return unless user

    role_name = user.role&.name.to_s.downcase

    # 1. Super Admin : Accès total
    if role_name == 'super_admin' || role_name == 'super admin'
      can :manage, :all
      return
    end

    # 2. Permissions Dynamiques (segmentées par pays)
    user.role.permissions.each do |permission|
      begin
        subject_str, action_str = permission.name.split('.')
        subject = (subject_str == 'all') ? :all : subject_str.classify.constantize
        action  = action_str.to_sym

        if subject.respond_to?(:column_names) && subject.column_names.include?('country_id')
          can action, subject, country_id: Current.country&.id
        else
          can action, subject
        end
      rescue NameError
        next
      end
    end

    apply_role_specific_rules(user)
  end

  private

  def apply_role_specific_rules(user)
    role_name = user.role&.name.to_s.downcase
    case role_name
    when 'student'
      if defined?(LoanFolder)
        can :read, LoanFolder, applicant_id: user.id
      end
      can :update, User, id: user.id
    when 'administrator', 'admin', 'supervisor'
      can :manage, User, countries: { id: user.countries.pluck(:id) }
      can :manage, Permission
    end
  end
end