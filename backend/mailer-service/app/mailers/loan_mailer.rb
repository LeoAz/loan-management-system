class LoanMailer < ApplicationMailer

  def welcome_email
    @email = params[:email]
    @amount = params[:amount]
    
    mail(
      to: @email,
      subject: "Félicitations ! Votre prêt Scolaris est validé"
    )
  end
end