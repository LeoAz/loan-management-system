class EventLog < ApplicationRecord
  validates :event_type, presence: true
end
