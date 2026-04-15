require 'aws-sdk-s3'

aws_config = {
  region: ENV.fetch('AWS_REGION', 'us-east-1'),
  access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
  secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test')
}

if Rails.env.development? || Rails.env.test?
  aws_config[:endpoint] = ENV.fetch('AWS_ENDPOINT_URL', 'http://localstack:4566')
  aws_config[:force_path_style] = true
end

S3_CLIENT = Aws::S3::Client.new(aws_config)