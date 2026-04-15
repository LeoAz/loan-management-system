class ApplicationMailer < ActionMailer::Base
  default from: ENV.fetch('MAILER_FROM', 'notifications@scolaris.com')
  layout "mailer"
end
