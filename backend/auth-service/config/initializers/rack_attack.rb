class Rack::Attack
  Rack::Attack.cache.store = ActiveSupport::Cache::RedisCacheStore.new(url: "redis://scolaris-redis:6379/1")

  # 1. Limite globale par IP (Protection contre le flood)
  throttle('req/ip', limit: 10, period: 1.second) do |req|
    req.ip
  end

  

  # 2. Protection Brute-force sur le Login
  throttle('login/email', limit: 5, period: 1.minute) do |req|
    if req.path == '/api/auth/login' && req.post?
      # Lecture du body JSON
      body = req.body.read
      req.body.rewind # Crucial pour que Rails puisse relire le body après

      if body.present?
        data = JSON.parse(body) rescue {}
        login_param = data.dig('user', 'login') || data.dig('user', 'email')
        login_param.to_s.downcase.strip.presence
      end
    end
  end

  # --- Réponse personnalisée ---
  self.throttled_responder = lambda do |request|
    match_data = request.env['rack.attack.match_data']

    [ 429,
      { 'Content-Type' => 'application/json', 'Retry-After' => match_data[:period].to_s },
      [{
         status: 429,
         error: "Trop de tentatives.",
         details: "Limite atteinte pour #{match_data[:name]}. Réessayez dans quelques instants."
       }.to_json]
    ]
  end
end