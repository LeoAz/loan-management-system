class UserCountry < ApplicationRecord
  belongs_to :user
  belongs_to :country

  # Un utilisateur ne peut pas être lié deux fois au même pays
  validates :user_id, uniqueness: { scope: :country_id }

  # À chaque modification des liens pays-utilisateur, publier un event de synchro utilisateur
  # On inclut :destroy mais on protège le cas où l'utilisateur est en cours de suppression (cascade)
  after_commit :sync_user_updated, on: [:create, :destroy]

  private

  def sync_user_updated
    # Protéger contre les suppressions en cascade: si l'utilisateur est en cours de destruction ou n'existe plus, on ignore
    return unless user && user.persisted?

    # Recharger pour inclure la dernière liste des pays
    user.reload
    EventPublisherService.publish('user', 'updated', user.send(:sync_payload))
  end
end
