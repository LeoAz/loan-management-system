module MailHelper
  def logo_url
    ENV["LOGO_URL"].presence || nil
  end

  def platform_url
    ENV["PLATFORM_URL"].presence || "https://scolaris.app"
  end

  def support_email
    ENV["SUPPORT_EMAIL"].presence || "support@scolaris.app"
  end

  def current_year
    Date.current.year
  end

  def format_currency(amount, currency = "XOF")
    return "N/A" unless amount.present?

    formatted_amount = number_with_delimiter(amount.to_i, delimiter: " ")
    "#{formatted_amount} #{currency}"
  end

  def status_badge_class(status)
    case status.to_s.downcase
    when "validated", "approved"
      "badge-approved"
    when "rejected"
      "badge-rejected"
    else
      "badge-submitted"
    end
  end

  def status_label(status, is_complaint = false)
    default = is_complaint ? "PENDING" : "SUBMITTED"
    (status || default).to_s.upcase
  end

  def accent_color(status)
    case status.to_s.downcase
    when "rejected"
      "#dc2626"
    when "validated", "approved"
      "#16a34a"
    else
      "#2563eb"
    end
  end

  def status_icon(status)
    case status.to_s.downcase
    when "rejected"
      "❌"
    when "validated", "approved"
      "✅"
    else
      "📋"
    end
  end
end
