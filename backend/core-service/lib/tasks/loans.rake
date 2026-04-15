namespace :loans do
  desc "Send reminders for overdue installments (5 days after due date)"
  task remind_overdue: :environment do
    puts "Checking for overdue installments..."
    Loans::OverdueReminderService.call
    puts "Done."
  end
end
