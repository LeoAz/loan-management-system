Sidekiq.configure_server do |config|
  config.redis = { 
    url: ENV.fetch('REDIS_URL', 'redis://redis:6379/1'),
    connect_timeout: 10,
    read_timeout: 10,
    write_timeout: 10
  }
end

Sidekiq.configure_client do |config|
  config.redis = { 
    url: ENV.fetch('REDIS_URL', 'redis://redis:6379/1'),
    connect_timeout: 10,
    read_timeout: 10,
    write_timeout: 10
  }
end